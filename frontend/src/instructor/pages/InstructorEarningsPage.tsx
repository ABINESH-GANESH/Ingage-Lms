import React from 'react';
import { DollarSign, TrendingUp, CreditCard, Clock, ArrowDownRight } from 'lucide-react';

export const InstructorEarningsPage: React.FC = () => {
  const earningsData = {
    grossSales: 64500,
    instructorShare: 45150, // 70%
    paidOut: 30000,
    pendingPayout: 15150,
  };

  const transactions = [
    {
      id: 'tx_1',
      student: 'Alex Student',
      course: 'Full Stack JavaScript Mastery',
      amount: '₹799',
      share: '₹559.30',
      date: 'Today, 11:20 AM',
      status: 'Settled',
    },
    {
      id: 'tx_2',
      student: 'Priya Sharma',
      course: 'Generative AI & LLM Application Development',
      amount: '₹1,199',
      share: '₹839.30',
      date: 'Yesterday, 03:45 PM',
      status: 'Settled',
    },
    {
      id: 'tx_3',
      student: 'Kavita Menon',
      course: 'AWS Certified Solutions Architect',
      amount: '₹999',
      share: '₹699.30',
      date: '12 Nov 2026',
      status: 'Settled',
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 font-['Plus_Jakarta_Sans']">
          Earnings & Payouts
        </h1>
        <p className="text-sm text-slate-500">
          Track course enrollments revenue, 70% instructor commission, and payout disbursements.
        </p>
      </div>

      {/* Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Gross Course Sales</span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-['Plus_Jakarta_Sans'] mt-2">
            ₹{earningsData.grossSales.toLocaleString()}
          </div>
          <p className="text-xs text-slate-400 mt-1">Platform Total Volume</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Your Net Earnings</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-['Plus_Jakarta_Sans'] mt-2">
            ₹{earningsData.instructorShare.toLocaleString()}
          </div>
          <p className="text-xs text-emerald-600 font-medium mt-1">70% Faculty Share</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Disbursed Payouts</span>
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <ArrowDownRight className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-['Plus_Jakarta_Sans'] mt-2">
            ₹{earningsData.paidOut.toLocaleString()}
          </div>
          <p className="text-xs text-slate-400 mt-1">Transferred to Bank Account</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Pending Clearance</span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-['Plus_Jakarta_Sans'] mt-2">
            ₹{earningsData.pendingPayout.toLocaleString()}
          </div>
          <p className="text-xs text-amber-600 font-medium mt-1">Processed on 1st of month</p>
        </div>
      </div>

      {/* Transaction Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="p-5 border-b border-slate-100">
          <h3 className="font-bold text-slate-800 text-base font-['Plus_Jakarta_Sans']">
            Recent Enrolment Transactions
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold border-b border-slate-200">
                <th className="py-3 px-6">Student</th>
                <th className="py-3 px-6">Course</th>
                <th className="py-3 px-6">Paid Price</th>
                <th className="py-3 px-6">Your 70% Share</th>
                <th className="py-3 px-6">Date</th>
                <th className="py-3 px-6">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-50/60 transition">
                  <td className="py-4 px-6 font-semibold text-slate-800">{tx.student}</td>
                  <td className="py-4 px-6 text-slate-700">{tx.course}</td>
                  <td className="py-4 px-6 font-medium text-slate-900">{tx.amount}</td>
                  <td className="py-4 px-6 font-bold text-emerald-600">{tx.share}</td>
                  <td className="py-4 px-6 text-slate-500 text-xs">{tx.date}</td>
                  <td className="py-4 px-6">
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {tx.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

