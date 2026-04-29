import * as React from 'react';
import { useEffect, Suspense } from 'react';
import { useRouter } from 'next/router';

import { homePageBookSumState, homePageQueryState } from 'atoms';
import CommonLayout from 'components/v2/Layout';
import { FilteredChips } from 'components/v2/Chips/FilteredChips';
import Head from 'next/head';
import type { NextPage } from 'next';
import { PAGE_SIZE } from 'const';
import Pagination from 'components/v2/Pagination';
import dynamic from 'next/dynamic';
import { useRecoilState } from 'recoil';

const BookList = dynamic(
  import('components/v2/Cards/ShoppingItemCardList'),
  { ssr: false }
);

const Home: NextPage = () => {
  const router = useRouter(); // ✅ inside component

  const [homePageQueryData, setHomePageQueryData] =
    useRecoilState(homePageQueryState);
  const [homePageBookSum] = useRecoilState(homePageBookSumState);

  // ✅ SINGLE auth check
  useEffect(() => {
    const token = localStorage.getItem('token');

    if (!token) {
      router.push('/login');
    }
  }, [router]);

  const handleClickPagination = (page: number) => {
    setHomePageQueryData({ ...homePageQueryData, page });
  };

  const handleLogout = () => {
    localStorage.removeItem('token'); // ✅ correct key
    router.push('/login');
  };

  return (
    <>
      <Head>
        <title>Bookstore Home</title>
        <meta name="description" content="Bookstore Home Page" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <CommonLayout>
        {/* ✅ Logout button inside return */}
        <div className="flex justify-end p-4">
          <button onClick={handleLogout} className="text-red-500">
            Logout
          </button>
        </div>

        {(homePageQueryData.sort || homePageQueryData.type) && (
          <FilteredChips
            data={homePageQueryData}
            onChange={setHomePageQueryData}
          />
        )}

        <Suspense fallback={<div>Loading...</div>}>
          <BookList
            page={homePageQueryData?.page || 1}
            pageSize={PAGE_SIZE}
          />
        </Suspense>

        <div className="flex justify-center pt-6">
          <Pagination
            currentPage={homePageQueryData?.page || 1}
            pages={Math.round(homePageBookSum / PAGE_SIZE)}
            onClick={handleClickPagination}
          />
        </div>
      </CommonLayout>
    </>
  );
};

export default Home;