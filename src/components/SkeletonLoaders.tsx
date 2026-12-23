import React from 'react';

/**
 * Base Shimmer component providing consistent healthcare UI skeleton animation
 */
export const Shimmer: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    className={`animate-pulse bg-gradient-to-r from-slate-200 via-slate-100 to-slate-200 rounded-md ${className}`}
  />
);

/**
 * Skeleton for the Top Stat Metric Cards (Upcoming Appointments, Completed Services, Plan, Rating, etc.)
 */
export const DashboardStatsSkeleton: React.FC<{ count?: number; cols?: string }> = ({
  count = 4,
  cols = 'grid-cols-2 sm:grid-cols-4',
}) => {
  return (
    <div className={`grid ${cols} gap-3.5`}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="p-4 rounded-xl bg-white border border-slate-200/90 shadow-2xs space-y-2">
          <Shimmer className="h-3 w-24" />
          <Shimmer className="h-7 w-20 rounded-lg" />
          <Shimmer className="h-2.5 w-32 opacity-70" />
        </div>
      ))}
    </div>
  );
};

/**
 * Skeleton for the Welcome / Care Overview Banner
 */
export const WelcomeBannerSkeleton: React.FC = () => {
  return (
    <div className="p-6 rounded-2xl cx-dark-gradient border border-indigo-900/50 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-2.5 flex-1">
        <Shimmer className="h-3 w-36 bg-slate-800" />
        <Shimmer className="h-7 w-64 bg-slate-800 rounded-lg" />
        <Shimmer className="h-3.5 w-full max-w-md bg-slate-800" />
      </div>
      <Shimmer className="h-10 w-36 rounded-xl bg-slate-800 shrink-0" />
    </div>
  );
};

/**
 * Skeleton for Upcoming Appointment Card in Overview
 */
export const CareOverviewSkeleton: React.FC = () => {
  return (
    <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="space-y-1.5">
          <Shimmer className="h-4 w-28" />
          <Shimmer className="h-3 w-40" />
        </div>
        <Shimmer className="h-5 w-24 rounded-full" />
      </div>

      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 w-full sm:w-auto">
          <Shimmer className="w-14 h-14 rounded-xl shrink-0" />
          <div className="space-y-2 flex-1">
            <div className="flex items-center gap-2">
              <Shimmer className="h-4 w-36" />
              <Shimmer className="h-4 w-10 rounded" />
            </div>
            <Shimmer className="h-3 w-48" />
            <div className="flex items-center gap-3 pt-0.5">
              <Shimmer className="h-3 w-24" />
              <Shimmer className="h-3 w-28" />
            </div>
          </div>
        </div>

        <div className="flex sm:flex-col items-center sm:items-end gap-2 w-full sm:w-auto justify-between shrink-0">
          <Shimmer className="h-4 w-20" />
          <Shimmer className="h-8 w-28 rounded-lg" />
        </div>
      </div>
    </div>
  );
};

/**
 * Skeleton for Appointment List Items
 */
export const AppointmentCardSkeleton: React.FC = () => {
  return (
    <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-2xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
      <div className="flex items-start gap-3 w-full md:w-auto">
        <Shimmer className="w-12 h-12 rounded-xl shrink-0" />
        <div className="space-y-2 flex-1">
          <div className="flex items-center gap-2">
            <Shimmer className="h-4 w-32" />
            <Shimmer className="h-4 w-20 rounded-full" />
          </div>
          <Shimmer className="h-3 w-44" />
          <Shimmer className="h-2.5 w-52" />
        </div>
      </div>

      <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end shrink-0">
        <div className="space-y-1 text-right">
          <Shimmer className="h-4 w-16 ml-auto" />
          <Shimmer className="h-3 w-12 ml-auto" />
        </div>
        <Shimmer className="h-8 w-24 rounded-lg" />
      </div>
    </div>
  );
};

/**
 * Skeleton for Incoming Caretaker Appointment Requests
 */
export const RequestCardSkeleton: React.FC = () => {
  return (
    <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
      <div className="space-y-2 flex-1">
        <div className="flex items-center gap-2">
          <Shimmer className="h-4 w-40" />
          <Shimmer className="h-4 w-20 rounded-full" />
        </div>
        <Shimmer className="h-3.5 w-48" />
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Shimmer className="h-3 w-32" />
          <Shimmer className="h-3 w-40" />
        </div>
        <Shimmer className="h-8 w-full max-w-md rounded-lg" />
      </div>

      <div className="flex items-center gap-2 w-full md:w-auto shrink-0">
        <Shimmer className="h-9 w-24 rounded-lg" />
        <Shimmer className="h-9 w-24 rounded-lg" />
      </div>
    </div>
  );
};

/**
 * Skeleton for Care Requirements Card
 */
export const CareRequirementsSkeleton: React.FC = () => {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className={`p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2 ${i >= 2 ? 'md:col-span-2' : ''}`}>
            <Shimmer className="h-2.5 w-24" />
            <Shimmer className="h-4 w-48" />
            <Shimmer className="h-3 w-36" />
          </div>
        ))}
      </div>
    </div>
  );
};

/**
 * Skeleton for Certificate Verification Queue Cards
 */
export const VerificationItemSkeleton: React.FC = () => {
  return (
    <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-2xs space-y-3">
      <div className="flex items-start justify-between">
        <div className="space-y-1.5">
          <Shimmer className="h-4 w-56" />
          <Shimmer className="h-3 w-40" />
        </div>
        <Shimmer className="h-5 w-24 rounded" />
      </div>
      <div className="p-3 rounded-lg bg-slate-50 space-y-1.5">
        <Shimmer className="h-3 w-48" />
        <Shimmer className="h-3 w-full" />
      </div>
    </div>
  );
};

/**
 * Skeleton for Skills & Qualifications Tab
 */
export const SkillsQualificationsSkeleton: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Shimmer className="h-3 w-44" />
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Shimmer key={i} className="h-8 w-28 rounded-lg" />
          ))}
        </div>
      </div>
      <div className="space-y-3 pt-2">
        <Shimmer className="h-3 w-52" />
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center gap-3">
              <Shimmer className="w-5 h-5 rounded-full shrink-0" />
              <Shimmer className="h-3.5 w-64 flex-1" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/**
 * Skeleton for Monthly Earnings & Payout Statements
 */
export const EarningsWidgetSkeleton: React.FC = () => {
  return (
    <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div className="space-y-2 flex-1">
        <Shimmer className="h-3 w-36 bg-slate-800" />
        <Shimmer className="h-8 w-32 bg-slate-800 rounded-lg" />
        <Shimmer className="h-3 w-64 bg-slate-800" />
      </div>
      <Shimmer className="h-10 w-44 rounded-xl bg-slate-800" />
    </div>
  );
};

/**
 * Skeleton for Payout and Payment List Rows
 */
export const PaymentRowsSkeleton: React.FC<{ count?: number }> = ({ count = 3 }) => {
  return (
    <div className="divide-y divide-slate-100">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="py-3 flex items-center justify-between gap-4">
          <div className="space-y-1.5 flex-1">
            <Shimmer className="h-3.5 w-48" />
            <Shimmer className="h-2.5 w-32" />
          </div>
          <div className="space-y-1.5 text-right shrink-0">
            <Shimmer className="h-4 w-16 ml-auto" />
            <Shimmer className="h-4 w-20 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
};
