import { useEffect } from 'react';
import { usePage } from '@inertiajs/react';

export default function AuthenticatedLayout({ header, children }) {
    const user = usePage().props.auth.user;

    useEffect(() => {
        // 現在の履歴エントリを安全に置き換え
        window.history.replaceState(null, '', window.location.href);

        // ブラウザの「戻る」ボタンが押されたときの対策
        const handlePopState = () => {
            // 履歴を残さず強制的にログイン画面へリダイレクト
            window.location.replace('/login');
        };

        window.addEventListener('popstate', handlePopState);
        return () => {
            window.removeEventListener('popstate', handlePopState);
        };
    }, []);

    return (
        <div className="min-h-screen bg-gray-100">
            {header && (
                <header className="bg-white shadow">
                    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
                        {header}
                    </div>
                </header>
            )}

            <main>{children}</main>
        </div>
    );
}