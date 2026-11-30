import React from 'react';
import { Link, Head } from '@inertiajs/react';

export default function Welcome({ auth }) {
    return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-gray-100">
            <Head title="トップページ" />
            
            {/* ★ 改行を入れて「株式会社○○」と「スケジュール管理」を表示 */}
            <h1 className="text-4xl font-bold mb-8 text-gray-800 text-center leading-relaxed">
                株式会社○○<br />
                スケジュール管理
            </h1>
            
            <div>
                {auth.user ? (
                    <Link
                        href={route('dashboard')}
                        className="px-6 py-3 bg-blue-600 text-white rounded-lg shadow hover:bg-blue-700 font-medium"
                    >
                        マイページへ
                    </Link>
                ) : (
                    <Link
                        href={route('login')}
                        className="px-6 py-3 bg-indigo-600 text-white rounded-lg shadow hover:bg-indigo-700 font-medium"
                    >
                        ログイン画面
                    </Link>
                )}
            </div>
        </div>
    );
}