import React, { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm, router } from '@inertiajs/react';

export default function Index({ auth, users, filters }) {
    // 検索用フォーム
    const [searchForm, setSearchForm] = useState({
        name: filters.name || '',
        full_name: filters.full_name || '',
        department: filters.department || '',
        role: filters.role || '',
    });

    // 登録・編集用 Inertia form（idはフォーム内部の処理でのみ保持し、表示はしません）
    const { data, setData, post, put, delete: destroy, processing, reset, errors } = useForm({
        id: '',
        employee_number: '',
        name: '',
        full_name: '',
        email: '',
        department: 'システム部',
        is_admin: 0,
        role: 'Class_NA',
        password: '',
    });

    const [isEditing, setIsEditing] = useState(false);
    const [showModal, setShowModal] = useState(false);

    // 検索実行
    const handleSearch = (e) => {
        e.preventDefault();
        router.get(route('admin.users.index'), searchForm, { preserveState: true });
    };

    // 検索リセット
    const handleResetSearch = () => {
        setSearchForm({ name: '', full_name: '', department: '', role: '' });
        router.get(route('admin.users.index'));
    };

    // 新規登録モーダルを開く
    const openCreateModal = () => {
        reset();
        setIsEditing(false);
        setShowModal(true);
    };

    // 編集モーダルを開く
    const openEditModal = (user) => {
        setData({
            id: user.id,
            employee_number: user.employee_number || '',
            name: user.name,
            full_name: user.full_name,
            email: user.email,
            department: user.department,
            is_admin: user.is_admin,
            role: user.role,
            password: '',
        });
        setIsEditing(true);
        setShowModal(true);
    };

    // 登録・更新送信
    const handleSubmit = (e) => {
        e.preventDefault();
        if (isEditing) {
            put(route('admin.users.update', data.id), {
                onSuccess: () => { setShowModal(false); reset(); },
            });
        } else {
            post(route('admin.users.store'), {
                onSuccess: () => { setShowModal(false); reset(); },
            });
        }
    };

    // 削除処理
    const handleDelete = (id) => {
        if (confirm('本当にこのユーザーを削除しますか？')) {
            destroy(route('admin.users.destroy', id));
        }
    };

    return (
        <AuthenticatedLayout
            header={
                <div className="flex justify-between items-center">
                    <h2 className="text-xl font-semibold leading-tight text-gray-800">
                        ユーザー管理画面（管理者専用）
                    </h2>
                    <div className="flex items-center space-x-4">
                        <span className="text-sm text-gray-600">{auth.user.full_name} さん</span>
                        <a
                            href={route('dashboard')}
                            className="px-3 py-1.5 bg-gray-600 text-white text-sm rounded-md hover:bg-gray-700"
                        >
                            スケジュール画面へ戻る
                        </a>
                    </div>
                </div>
            }
        >
            <Head title="ユーザー管理" />

            <div className="py-12">
                <div className="mx-auto max-w-7xl sm:px-6 lg:px-8">
                    
                    {/* 検索フィルターエリア */}
                    <div className="bg-white p-4 rounded-lg shadow mb-6">
                        <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
                            <div>
                                <label className="block text-xs font-medium text-gray-700">ユーザー名</label>
                                <input
                                    type="text"
                                    value={searchForm.name}
                                    onChange={e => setSearchForm({...searchForm, name: e.target.value})}
                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-700">氏名</label>
                                <input
                                    type="text"
                                    value={searchForm.full_name}
                                    onChange={e => setSearchForm({...searchForm, full_name: e.target.value})}
                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-700">所属</label>
                                <select
                                    value={searchForm.department}
                                    onChange={e => setSearchForm({...searchForm, department: e.target.value})}
                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm text-sm"
                                >
                                    <option value="">すべて</option>
                                    <option value="システム部">システム部</option>
                                    <option value="総務部">総務部</option>
                                    <option value="営業部">営業部</option>
                                    <option value="開発部">開発部</option>
                                    <option value="製造部">製造部</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-700">職域</label>
                                <select
                                    value={searchForm.role}
                                    onChange={e => setSearchForm({...searchForm, role: e.target.value})}
                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm text-sm"
                                >
                                    <option value="">すべて</option>
                                    <option value="Class_NA">一般職 (Class_NA)</option>
                                    <option value="Class_K">K級職 (Class_K)</option>
                                    <option value="Class_B">B級職 (Class_B)</option>
                                </select>
                            </div>
                            <div className="flex space-x-2">
                                <button type="submit" className="w-full bg-indigo-600 text-white py-2 px-3 rounded-md text-sm hover:bg-indigo-700">
                                    検索
                                </button>
                                <button type="button" onClick={handleResetSearch} className="w-full bg-gray-300 text-gray-700 py-2 px-3 rounded-md text-sm hover:bg-gray-400">
                                    リセット
                                </button>
                            </div>
                        </form>
                    </div>

                    {/* 新規登録ボタン */}
                    <div className="mb-6 flex justify-end">
                        <button
                            onClick={openCreateModal}
                            className="bg-green-600 text-white px-4 py-2 rounded-md shadow hover:bg-green-700 text-sm font-bold"
                        >
                            + 新規ユーザー登録
                        </button>
                    </div>

                    {/* ユーザー一覧テーブル */}
                    <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg p-6">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">社員番号</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">ユーザー名 / 氏名</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">メールアドレス</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">所属</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">権限 / ロール</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">操作</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {users.map(u => (
                                    <tr key={u.id}>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-mono font-medium text-gray-700">{u.employee_number || '-'}</td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="text-sm font-medium text-gray-900">{u.name}</div>
                                            <div className="text-sm text-gray-500">{u.full_name}</div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{u.email}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{u.department}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                            <div>{u.is_admin === 1 ? '管理者(システム部)' : '一般'}</div>
                                            <div className="text-xs text-gray-400">{u.role}</div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                            <button onClick={() => openEditModal(u)} className="text-indigo-600 hover:text-indigo-900 mr-4">編集</button>
                                            <button onClick={() => handleDelete(u.id)} className="text-red-600 hover:text-red-900">削除</button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* 登録・編集モーダル */}
                    {showModal && (
                        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center p-4 z-50">
                            <div className="bg-white rounded-lg max-w-lg w-full p-6">
                                <h3 className="text-lg font-medium text-gray-900 mb-4">
                                    {isEditing ? 'ユーザー編集' : '新規ユーザー登録'}
                                </h3>
                                <form onSubmit={handleSubmit}>
                                    <div className="mb-3">
                                        <label className="block text-sm font-medium text-gray-700">社員番号</label>
                                        <input
                                            type="text"
                                            value={data.employee_number}
                                            onChange={e => setData('employee_number', e.target.value)}
                                            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                                            placeholder="例: EMP0001"
                                        />
                                        {errors.employee_number && <div className="text-red-500 text-xs">{errors.employee_number}</div>}
                                    </div>
                                    <div className="mb-3">
                                        <label className="block text-sm font-medium text-gray-700">ユーザー名</label>
                                        <input
                                            type="text"
                                            value={data.name}
                                            onChange={e => setData('name', e.target.value)}
                                            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                                        />
                                        {errors.name && <div className="text-red-500 text-xs">{errors.name}</div>}
                                    </div>
                                    <div className="mb-3">
                                        <label className="block text-sm font-medium text-gray-700">氏名</label>
                                        <input
                                            type="text"
                                            value={data.full_name}
                                            onChange={e => setData('full_name', e.target.value)}
                                            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                                        />
                                        {errors.full_name && <div className="text-red-500 text-xs">{errors.full_name}</div>}
                                    </div>
                                    <div className="mb-3">
                                        <label className="block text-sm font-medium text-gray-700">メールアドレス</label>
                                        <input
                                            type="email"
                                            value={data.email}
                                            onChange={e => setData('email', e.target.value)}
                                            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                                        />
                                        {errors.email && <div className="text-red-500 text-xs">{errors.email}</div>}
                                    </div>
                                    <div className="mb-3">
                                        <label className="block text-sm font-medium text-gray-700">所属</label>
                                        <select
                                            value={data.department}
                                            onChange={e => setData('department', e.target.value)}
                                            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                                        >
                                            <option value="システム部">システム部</option>
                                            <option value="総務部">総務部</option>
                                            <option value="営業部">営業部</option>
                                            <option value="開発部">開発部</option>
                                            <option value="製造部">製造部</option>
                                        </select>
                                    </div>
                                    <div className="mb-3">
                                        <label className="block text-sm font-medium text-gray-700">権限 (is_admin)</label>
                                        <select
                                            value={data.is_admin}
                                            onChange={e => setData('is_admin', Number(e.target.value))}
                                            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                                        >
                                            <option value={0}>管理者権限なし (0)</option>
                                            <option value={1}>管理者権限あり (1)</option>
                                        </select>
                                    </div>
                                    <div className="mb-4">
                                        <label className="block text-sm font-medium text-gray-700">職域</label>
                                        <select
                                            value={data.role}
                                            onChange={e => setData('role', e.target.value)}
                                            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                                        >
                                            <option value="Class_NA">一般職 (Class_NA)</option>
                                            <option value="Class_K">K級職 (Class_K)</option>
                                            <option value="Class_B">B級職 (Class_B)</option>
                                        </select>
                                    </div>

                                    <div className="flex justify-end space-x-3">
                                        <button
                                            type="button"
                                            onClick={() => setShowModal(false)}
                                            className="bg-gray-300 text-gray-700 px-4 py-2 rounded-md text-sm hover:bg-gray-400"
                                        >
                                            キャンセル
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={processing}
                                            className="bg-indigo-600 text-white px-4 py-2 rounded-md text-sm hover:bg-indigo-700"
                                        >
                                            保存する
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    )}

                </div>
            </div>
        </AuthenticatedLayout>
    );
}