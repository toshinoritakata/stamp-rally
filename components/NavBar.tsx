'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from './AuthProvider';

export default function NavBar() {
  const { user, appUser, signOut } = useAuth();
  const pathname = usePathname();

  const linkClass = (href: string) =>
    `px-3 py-1 rounded-md text-sm font-medium transition-colors ${
      pathname === href
        ? 'bg-blue-600 text-white'
        : 'text-gray-700 hover:bg-gray-200'
    }`;

  return (
    <nav className="sticky top-0 z-50 bg-white border-b border-gray-200 shadow-sm">
      <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
        <span className="font-bold text-lg text-blue-700 shrink-0">スタンプラリー</span>

        {user && (
          <div className="flex items-center gap-1">
            <Link href="/map" className={linkClass('/map')}>マップ</Link>
            <Link href="/stamps" className={linkClass('/stamps')}>スタンプ帳</Link>
            {appUser?.isAdmin && (
              <Link href="/admin" className={linkClass('/admin')}>管理</Link>
            )}
          </div>
        )}

        {user ? (
          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden sm:block text-sm text-gray-600 truncate max-w-32">
              {user.displayName}
            </span>
            <button
              onClick={signOut}
              className="text-sm px-3 py-1 rounded-md bg-gray-100 hover:bg-gray-200 transition-colors"
            >
              ログアウト
            </button>
          </div>
        ) : null}
      </div>
    </nav>
  );
}
