import { NextApiRequest, NextApiResponse } from "next";
import { Counter, Histogram, Registry } from "prom-client";
import prisma from "../../../lib/prisma";
import { BookType } from "@prisma/client";

/**
 * ================= METRICS SETUP =================
 */
const register = new Registry();

const httpRequestsTotal =
  (global as any).httpRequestsTotal ||
  new Counter({
    name: "http_requests_total",
    help: "Total number of HTTP requests",
    labelNames: ["method", "route", "status"],
    registers: [register],
  });

const httpRequestDuration =
  (global as any).httpRequestDuration ||
  new Histogram({
    name: "http_request_duration_seconds",
    help: "Request duration in seconds",
    labelNames: ["method", "route", "status"],
    buckets: [0.1, 0.3, 0.5, 1, 2, 5],
    registers: [register],
  });

(global as any).httpRequestsTotal = httpRequestsTotal;
(global as any).httpRequestDuration = httpRequestDuration;

/**
 * ================= CONSTANTS =================
 */
const DEFAULT_PAGE_NUM = 1;
const DEFAULT_PAGE_SIZE = 8;

enum SortType {
  PRICE = "price",
  PUBLISHED_AT = "publishedAt",
}

enum SortOrder {
  ASC = "asc",
  DESC = "desc",
}

const sortTypes = Object.values(SortType);
const sortOrders = Object.values(SortOrder);
const bookTypes = Object.keys(BookType);

/**
 * ================= HANDLER =================
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const end = httpRequestDuration.startTimer();

  try {
    if (req.method === "GET") {
      const data = await getBookList(req);

      res.status(200).json(data);

      httpRequestsTotal.inc({
        method: req.method!,
        route: "/api/books",
        status: 200,
      });
    } else {
      res.status(405).json({ error: "Method not allowed" });

      httpRequestsTotal.inc({
        method: req.method!,
        route: "/api/books",
        status: 405,
      });
    }
  } catch (err: any) {
    console.error(err);

    res.status(500).json({ error: err.message });

    httpRequestsTotal.inc({
      method: req.method!,
      route: "/api/books",
      status: 500,
    });
  } finally {
    end({
      method: req.method!,
      route: "/api/books",
      status: res.statusCode,
    });
  }
}

/**
 * ================= BUSINESS LOGIC =================
 */
async function getBookList(req: NextApiRequest) {
  const query = parseBookListQuery(req.query, true, true);

  const books: any[] = await prisma.book.findMany({
    ...query,
    include: {
      authors: {
        select: {
          author: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
  });

  const bookIds = books.map((b) => b.id);

  const bookAverageRatings = await prisma.rating.groupBy({
    by: ["bookId"],
    _avg: { score: true },
    where: { bookId: { in: bookIds } },
    orderBy: { _avg: { score: "asc" } },
  });

  for (const rating of bookAverageRatings) {
    const index = books.findIndex((b) => b.id === rating.bookId);
    if (index !== -1) {
      books[index].averageRating = rating._avg.score;
    }
  }

  const bookCountRatings = await prisma.rating.groupBy({
    by: ["bookId"],
    _count: { bookId: true },
    where: { bookId: { in: bookIds } },
    orderBy: { _count: { bookId: "asc" } },
  });

  for (const rating of bookCountRatings) {
    const index = books.findIndex((b) => b.id === rating.bookId);
    if (index !== -1) {
      books[index].ratings = rating._count.bookId;
    }
  }

  const total = await prisma.book.count(parseBookListQuery(req.query));

  return {
    content: books,
    total,
  };
}

/**
 * ================= QUERY PARSER =================
 */
function parseBookListQuery(
  query: any,
  sorting = false,
  paging = false
) {
  const q: any = {};
  q.where = {};

  // filtering
  if (typeof query.type === "string") {
    if (!bookTypes.includes(query.type)) {
      throw new Error(
        `Parameter \`type\` must be one of [${bookTypes.join(", ")}].`
      );
    }
    q.where.type = query.type;
  }

  // sorting
  if (sorting && sortTypes.includes(query.sort)) {
    let order: SortOrder = SortOrder.ASC;

    if (sortOrders.includes(query.order)) {
      order = query.order;
    }

    if (query.sort === SortType.PRICE) {
      q.orderBy = { price: order };
    } else if (query.sort === SortType.PUBLISHED_AT) {
      q.orderBy = { publishedAt: order };
    }
  }

  // paging
  if (paging) {
    let page = DEFAULT_PAGE_NUM;
    let size = DEFAULT_PAGE_SIZE;

    if (typeof query.page === "string") {
      page = parseInt(query.page);
    }
    if (typeof query.size === "string") {
      size = parseInt(query.size);
    }

    if (size < 0 || size > 100) {
      throw new Error("Parameter `size` must between 0 and 100.");
    }

    q.take = size;
    q.skip = (page - 1) * size;
  }

  return q;
}