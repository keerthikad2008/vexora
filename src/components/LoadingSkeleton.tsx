import React from 'react';

export const DashboardSkeleton: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="vx-skeleton h-6 w-52 rounded-full" />
        <div className="vx-skeleton h-9 w-72 rounded-xl" />
        <div className="vx-skeleton h-4 w-80 rounded-lg" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="vx-glass rounded-2xl p-5 space-y-3">
            <div className="flex justify-between">
              <div className="vx-skeleton h-4 w-28 rounded" />
              <div className="vx-skeleton h-11 w-11 rounded-xl" />
            </div>
            <div className="vx-skeleton h-8 w-20 rounded-lg" />
            <div className="vx-skeleton h-3 w-36 rounded" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 vx-glass rounded-2xl p-5 h-80">
          <div className="vx-skeleton h-full w-full rounded-xl" />
        </div>
        <div className="lg:col-span-7 vx-glass rounded-2xl p-5 h-80">
          <div className="vx-skeleton h-full w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
};
