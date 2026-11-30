import React, { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm, router, Link } from '@inertiajs/react';

export default function Index({ auth, mySchedules, accessibleUsers, currentUser, filters = {} }) {
    const [activeTab, setActiveTab] = useState('my');
    
    // 本日の日付文字列 (YYYY-MM-DD)
    const todayStr = new Date().toISOString().split('T')[0];
    const [selectedDate, setSelectedDate] = useState(todayStr);

    const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
    const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());

    // 編集モーダル用のState
    const [isEditing, setIsEditing] = useState(false);
    const [editScheduleId, setEditScheduleId] = useState(null);

    // 管理者用の絞り込みフィルターState
    const [filterForm, setFilterForm] = useState({
        department: filters.department || '',
        role: filters.role || '',
    });

    const { data, setData, post, put, processing, reset, errors } = useForm({
        date: selectedDate,
        start_time: '08:00',
        end_time: '09:00',
        category: '仕事',
        title: '',
        content: '',
    });

    const generateTimeOptions = () => {
        let times = [];
        for (let hour = 8; hour <= 19; hour++) {
            for (let minute = 0; minute < 60; minute += 15) {
                if (hour === 19 && minute > 0) break;
                const hStr = String(hour).padStart(2, '0');
                const mStr = String(minute).padStart(2, '0');
                times.push(`${hStr}:${mStr}`);
            }
        }
        return times;
    };

    const timeOptions = generateTimeOptions();

    // 編集・削除権限判定ヘルパー関数
    const canModifySchedule = (scheduleOwner) => {
        if (currentUser.is_admin === 1) return true;
        if (scheduleOwner.id === currentUser.id) return true;

        const isSameDept = scheduleOwner.department === currentUser.department;

        if (currentUser.role === 'Class_K' && isSameDept && scheduleOwner.role !== 'Class_B') {
            return true;
        }
        if (currentUser.role === 'Class_B' && isSameDept) {
            return true;
        }
        return false;
    };

    const isJapaneseHoliday = (year, month, day) => {
        const m = month + 1;
        if (m === 1 && day === 1) return true;
        if (m === 2 && day === 11) return true;
        if (m === 2 && day === 23) return true;
        if (m === 4 && day === 29) return true;
        if (m === 5 && day === 3) return true;
        if (m === 5 && day === 4) return true;
        if (m === 5 && day === 5) return true;
        if (m === 8 && day === 11) return true;
        if (m === 11 && day === 3) return true;
        if (m === 11 && day === 23) return true;

        if (m === 3 && (day === 20 || day === 21)) {
            const vernalEquinox = Math.floor(20.8431 + 0.242194 * (year - 1980)) - Math.floor((year - 1980) / 4);
            if (day === vernalEquinox) return true;
        }
        if (m === 9 && (day === 22 || day === 23)) {
            const autumnalEquinox = Math.floor(23.2488 + 0.242194 * (year - 1980)) - Math.floor((year - 1980) / 4);
            if (day === autumnalEquinox) return true;
        }

        if (m === 1 && day >= 8 && day <= 14 && new Date(year, month, day).getDay() === 1) return true;
        if (m === 7 && day >= 15 && day <= 21 && new Date(year, month, day).getDay() === 1) return true;
        if (m === 9 && day >= 15 && day <= 21 && new Date(year, month, day).getDay() === 1) return true;
        if (m === 10 && day >= 8 && day <= 14 && new Date(year, month, day).getDay() === 1) return true;

        return false;
    };

    const getDayStyle = (year, month, day) => {
        const date = new Date(year, month, day);
        const dayOfWeek = date.getDay();
        if (dayOfWeek === 0 || isJapaneseHoliday(year, month, day)) {
            return 'text-red-600 bg-red-50 font-bold';
        }
        if (dayOfWeek === 6) {
            return 'text-blue-600 bg-blue-50 font-bold';
        }
        return 'text-gray-800 hover:bg-gray-100';
    };

    const generateCalendarDays = () => {
        const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();
        const totalDays = new Date(currentYear, currentMonth + 1, 0).getDate();
        let days = [];
        for (let i = 0; i < firstDayIndex; i++) {
            days.push(null);
        }
        for (let i = 1; i <= totalDays; i++) {
            days.push(i);
        }
        return days;
    };

    const handlePrevMonth = () => {
        if (currentMonth === 0) {
            setCurrentYear(currentYear - 1);
            setCurrentMonth(11);
        } else {
            setCurrentMonth(currentMonth - 1);
        }
    };

    const handleNextMonth = () => {
        if (currentMonth === 11) {
            setCurrentYear(currentYear + 1);
            setCurrentMonth(0);
        } else {
            setCurrentMonth(currentMonth + 1);
        }
    };

    const handleCurrentMonth = () => {
        const now = new Date();
        setCurrentYear(now.getFullYear());
        setCurrentMonth(now.getMonth());
    };

    const handleDateClick = (day) => {
        if (!day) return;
        const formattedMonth = String(currentMonth + 1).padStart(2, '0');
        const formattedDay = String(day).padStart(2, '0');
        const dateStr = `${currentYear}-${formattedMonth}-${formattedDay}`;

        if (dateStr < todayStr) {
            alert('過去の日付を選択することはできません。');
            return;
        }

        setSelectedDate(dateStr);
        if (!isEditing) {
            setData('date', dateStr);
        }
    };

    const handleStoreSubmit = (e) => {
        e.preventDefault();
        post(route('schedules.store'), {
            onSuccess: () => {
                reset('title', 'content');
                setData('date', selectedDate);
            },
        });
    };

    const openEditModal = (sch) => {
        setIsEditing(true);
        setEditScheduleId(sch.id);
        setData({
            date: sch.date,
            start_time: sch.start_time || '08:00',
            end_time: sch.end_time || '09:00',
            category: sch.category,
            title: sch.title,
            content: sch.content || '',
        });
    };

    const handleUpdateSubmit = (e) => {
        e.preventDefault();
        put(route('schedules.update', editScheduleId), {
            onSuccess: () => {
                setIsEditing(false);
                setEditScheduleId(null);
                reset();
                setData('date', selectedDate);
            },
        });
    };

    const handleDelete = (id) => {
        if (confirm('本当にこのスケジュールを削除しますか？')) {
            router.delete(route('schedules.destroy', id));
        }
    };

    const handleFilterSubmit = (e) => {
        e.preventDefault();
        router.get(route('dashboard'), filterForm, { preserveState: true });
    };

    const handleFilterReset = () => {
        setFilterForm({ department: '', role: '' });
        router.get(route('dashboard'), {}, { preserveState: true });
    };

    const filteredMySchedules = mySchedules.filter(s => s.date === selectedDate);

    return (
        <AuthenticatedLayout
            header={
                <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                    <h2 className="text-xl font-semibold leading-tight text-gray-800">
                        スケジュール管理メイン画面
                    </h2>

                    {/* ポータルに戻るボタン */}
                    <a
                        href="http://18.182.179.224/dashboard"
                        className="bg-gray-500 text-white px-4 py-2 rounded-md text-sm font-semibold hover:bg-gray-600 transition"
                    >
                        ポータルに戻る
                    </a>

                    <div className="flex items-center space-x-3">
                        <span className="text-sm text-gray-700 font-medium">
                            {auth.user.full_name} ({auth.user.department} / {auth.user.role})
                        </span>

                        {/* ★ 利用者マニュアルボタン */}
                        <a
                            href="./manual.html"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 bg-emerald-600 text-white text-sm font-medium rounded-md hover:bg-emerald-700 transition shadow"
                        >
                            利用者マニュアル
                        </a>

                        {auth.user.is_admin === 1 && (
                            <a
                                href={route('admin.users.index')}
                                className="px-3 py-1.5 bg-gray-800 text-white text-sm rounded-md hover:bg-gray-700 transition"
                            >
                                ユーザー管理
                            </a>
                        )}
                        <Link
                            href={route('logout')}
                            method="post"
                            as="button"
                            className="px-3 py-1.5 bg-red-600 text-white text-sm font-medium rounded-md hover:bg-red-700 transition shadow"
                        >
                            ログアウト
                        </Link>
                    </div>
                </div>
            }
        >
            <Head title="スケジュール画面" />

            <div className="py-8">
                <div className="mx-auto max-w-7xl sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-6">
                    
                    {/* 左側：ミニカレンダー ＆ 新規登録フォーム */}
                    <div className="md:col-span-1 space-y-6">
                        
                        {/* ミニカレンダー */}
                        <div className="bg-white p-4 rounded-lg shadow">
                            <div className="flex justify-between items-center mb-3">
                                <button onClick={handlePrevMonth} className="text-gray-600 hover:text-black font-bold px-2">&lt;</button>
                                <span className="font-bold text-gray-800 text-sm">{currentYear}年 {currentMonth + 1}月</span>
                                <button onClick={handleNextMonth} className="text-gray-600 hover:text-black font-bold px-2">&gt;</button>
                            </div>
                            
                            <div className="mb-3 text-center">
                                <button
                                    onClick={handleCurrentMonth}
                                    className="px-3 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold rounded border transition shadow-sm"
                                >
                                    今月
                                </button>
                            </div>

                            <div className="grid grid-cols-7 text-center text-xs font-semibold text-gray-500 mb-2">
                                <span className="text-red-600">日</span><span>月</span><span>火</span><span>水</span><span>木</span><span>金</span><span className="text-blue-600">土</span>
                            </div>
                            <div className="grid grid-cols-7 gap-1 text-center text-sm">
                                {generateCalendarDays().map((day, index) => {
                                    const formattedMonth = String(currentMonth + 1).padStart(2, '0');
                                    const formattedDay = day ? String(day).padStart(2, '0') : '';
                                    const dateStr = day ? `${currentYear}-${formattedMonth}-${formattedDay}` : '';
                                    const isSelected = dateStr === selectedDate;
                                    const isPast = dateStr && dateStr < todayStr;

                                    return (
                                        <button
                                            key={index}
                                            disabled={!day}
                                            onClick={() => handleDateClick(day)}
                                            className={`py-1.5 rounded-md text-xs font-medium transition ${
                                                !day ? 'bg-transparent cursor-default' : 
                                                isPast ? 'text-gray-300 bg-gray-50 cursor-not-allowed' : 
                                                getDayStyle(currentYear, currentMonth, day)
                                            } ${isSelected ? '!ring-2 !ring-indigo-600 font-bold bg-indigo-200 text-indigo-900' : ''}`}
                                        >
                                            {day}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* 予定の新規登録 */}
                        <div className="bg-white p-4 rounded-lg shadow">
                            <h3 className="text-sm font-bold text-gray-900 mb-3">予定登録 ({selectedDate})</h3>
                            <form onSubmit={handleStoreSubmit}>
                                <div className="grid grid-cols-2 gap-2 mb-3">
                                    <div>
                                        <label className="block text-xs font-medium text-gray-700">開始時間</label>
                                        <select
                                            value={data.start_time}
                                            onChange={e => {
                                                const newStartTime = e.target.value;
                                                setData(data => ({
                                                    ...data,
                                                    start_time: newStartTime,
                                                    end_time: data.end_time <= newStartTime ? 
                                                        timeOptions[Math.min(timeOptions.indexOf(newStartTime) + 1, timeOptions.length - 1)] : 
                                                        data.end_time
                                                }));
                                            }}
                                            className="mt-1 block w-full rounded-md border-gray-300 text-xs shadow-sm"
                                        >
                                            {timeOptions.map(time => (
                                                <option key={time} value={time}>{time}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-gray-700">終了時間</label>
                                        <select
                                            value={data.end_time}
                                            onChange={e => setData('end_time', e.target.value)}
                                            className="mt-1 block w-full rounded-md border-gray-300 text-xs shadow-sm"
                                        >
                                            {timeOptions
                                                .filter(time => time > data.start_time)
                                                .map(time => (
                                                    <option key={time} value={time}>{time}</option>
                                                ))}
                                        </select>
                                    </div>
                                </div>
                                {errors.start_time && <div className="text-red-500 text-xs mb-3">{errors.start_time}</div>}
                                {errors.end_time && <div className="text-red-500 text-xs mb-3">{errors.end_time}</div>}
                                {errors.date && <div className="text-red-500 text-xs mb-3">{errors.date}</div>}

                                <div className="mb-3">
                                    <label className="block text-xs font-medium text-gray-700">カテゴリ</label>
                                    <select
                                        value={data.category}
                                        onChange={e => setData('category', e.target.value)}
                                        className="mt-1 block w-full rounded-md border-gray-300 text-xs shadow-sm"
                                    >
                                        <option value="仕事">仕事</option>
                                        <option value="プライベート">プライベート</option>
                                        <option value="重要">重要</option>
                                    </select>
                                </div>
                                <div className="mb-3">
                                    <label className="block text-xs font-medium text-gray-700">タイトル</label>
                                    <input
                                        type="text"
                                        value={data.title}
                                        onChange={e => setData('title', e.target.value)}
                                        className="mt-1 block w-full rounded-md border-gray-300 text-xs shadow-sm"
                                        placeholder="例: 定例会議"
                                    />
                                    {errors.title && <div className="text-red-500 text-xs">{errors.title}</div>}
                                </div>
                                <div className="mb-3">
                                    <label className="block text-xs font-medium text-gray-700">内容</label>
                                    <textarea
                                        value={data.content}
                                        onChange={e => setData('content', e.target.value)}
                                        className="mt-1 block w-full rounded-md border-gray-300 text-xs shadow-sm"
                                        rows="2"
                                    ></textarea>
                                </div>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="w-full bg-indigo-600 text-white py-2 rounded-md text-xs font-bold hover:bg-indigo-700"
                                >
                                    登録する
                                </button>
                            </form>
                        </div>

                    </div>

                    {/* 右側：スケジュール表示エリア */}
                    <div className="md:col-span-3 bg-white p-6 rounded-lg shadow">
                        
                        <div className="flex space-x-4 mb-6 border-b pb-3">
                            <button
                                className={`px-4 py-2 rounded-lg text-sm font-bold ${activeTab === 'my' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-700'}`}
                                onClick={() => setActiveTab('my')}
                            >
                                自分のスケジュール ({selectedDate})
                            </button>
                            <button
                                className={`px-4 py-2 rounded-lg text-sm font-bold ${activeTab === 'department' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-700'}`}
                                onClick={() => setActiveTab('department')}
                            >
                                {currentUser.is_admin === 1 ? `全ユーザーのスケジュール (${selectedDate})` : `同じ所属のユーザーのスケジュール (${selectedDate})`}
                            </button>
                        </div>

                        {activeTab === 'my' ? (
                            <div>
                                <h3 className="text-md font-bold text-gray-800 mb-4">{selectedDate} の予定一覧</h3>
                                {filteredMySchedules.length === 0 ? (
                                    <p className="text-sm text-gray-500">この日の予定はありません。</p>
                                ) : (
                                    <div className="space-y-3">
                                        {filteredMySchedules.map(sch => (
                                            <div key={sch.id} className="p-4 border rounded-lg flex justify-between items-start bg-gray-50">
                                                <div>
                                                    <span className="text-xs font-bold text-gray-700 bg-gray-200 px-2 py-1 rounded mr-2">
                                                        {sch.start_time} 〜 {sch.end_time}
                                                    </span>
                                                    <span className="text-xs font-bold px-2 py-1 bg-indigo-100 text-indigo-700 rounded mr-2">
                                                        {sch.category}
                                                    </span>
                                                    <span className="font-bold text-gray-900">{sch.title}</span>
                                                    <p className="text-sm text-gray-600 mt-1">{sch.content}</p>
                                                </div>
                                                <div className="flex space-x-2">
                                                    <button
                                                        onClick={() => openEditModal(sch)}
                                                        className="text-xs text-indigo-600 hover:text-indigo-900 font-bold px-2 py-1 bg-white border rounded shadow-sm"
                                                    >
                                                        編集
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(sch.id)}
                                                        className="text-xs text-red-600 hover:text-red-900 font-bold px-2 py-1 bg-white border rounded shadow-sm"
                                                    >
                                                        削除
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div>
                                <div className="flex justify-between items-center mb-4">
                                    <h3 className="text-md font-bold text-gray-800">
                                        {currentUser.is_admin === 1 ? `全ユーザーのスケジュール (${selectedDate})` : `所属メンバーのスケジュール (${selectedDate})`}
                                    </h3>
                                </div>

                                {currentUser.is_admin === 1 && (
                                    <form onSubmit={handleFilterSubmit} className="bg-gray-50 p-3 rounded-lg mb-4 flex flex-wrap gap-3 items-end border">
                                        <div>
                                            <label className="block text-xs font-medium text-gray-700 mb-1">部署</label>
                                            <select
                                                value={filterForm.department}
                                                onChange={e => setFilterForm({ ...filterForm, department: e.target.value })}
                                                className="rounded-md border-gray-300 text-xs shadow-sm"
                                            >
                                                <option value="">すべての部署</option>
                                                <option value="システム部">システム部</option>
                                                <option value="総務部">総務部</option>
                                                <option value="営業部">営業部</option>
                                                <option value="開発部">開発部</option>
                                                <option value="製造部">製造部</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-700 mb-1">ロール</label>
                                            <select
                                                value={filterForm.role}
                                                onChange={e => setFilterForm({ ...filterForm, role: e.target.value })}
                                                className="rounded-md border-gray-300 text-xs shadow-sm"
                                            >
                                                <option value="">すべてのロール</option>
                                                <option value="Class_B">B級職 (Class_B)</option>
                                                <option value="Class_K">K級職 (Class_K)</option>
                                                <option value="Class_NA">一般職 (Class_NA)</option>
                                            </select>
                                        </div>
                                        <div className="flex space-x-2">
                                            <button
                                                type="submit"
                                                className="bg-indigo-600 text-white text-xs px-3 py-2 rounded-md hover:bg-indigo-700 font-bold"
                                            >
                                                絞り込み
                                            </button>
                                            <button
                                                type="button"
                                                onClick={handleFilterReset}
                                                className="bg-gray-300 text-gray-700 text-xs px-3 py-2 rounded-md hover:bg-gray-400 font-bold"
                                            >
                                                リセット
                                            </button>
                                        </div>
                                    </form>
                                )}

                                {accessibleUsers.length === 0 ? (
                                    <p className="text-sm text-gray-500">条件に一致するメンバーがいません。</p>
                                ) : (
                                    accessibleUsers.map(member => {
                                        const memberFilteredSchedules = member.schedules.filter(sch => sch.date === selectedDate);

                                        return (
                                            <div key={member.id} className="mb-6 border-b pb-4">
                                                <div className="flex items-center space-x-2 mb-2">
                                                    <span className="font-bold text-gray-800">{member.name}</span>
                                                </div>
                                                {memberFilteredSchedules.length === 0 ? (
                                                    <p className="text-xs text-gray-400">この日の予定はありません。</p>
                                                ) : (
                                                    <ul className="space-y-2">
                                                        {memberFilteredSchedules.map(sch => {
                                                            const scheduleOwner = { id: member.id, department: member.department, role: member.role };
                                                            const canModify = canModifySchedule(scheduleOwner);

                                                            return (
                                                                <li key={sch.id} className="text-sm bg-gray-50 p-3 rounded flex justify-between items-center">
                                                                    <div>
                                                                        <span className="font-semibold text-gray-600 mr-2">
                                                                            [{sch.start_time} 〜 {sch.end_time}]
                                                                        </span>
                                                                        <span className="text-xs font-bold px-2 py-1 bg-indigo-100 text-indigo-700 rounded mr-2">
                                                                            {sch.category}
                                                                        </span>
                                                                        <span className="font-medium text-gray-800">{sch.title}</span>
                                                                        {sch.content && <p className="text-xs text-gray-500 mt-1">{sch.content}</p>}
                                                                    </div>
                                                                    {canModify && (
                                                                        <div className="flex space-x-2">
                                                                            <button
                                                                                onClick={() => openEditModal(sch)}
                                                                                className="text-xs text-indigo-600 hover:text-indigo-900 font-bold px-2 py-1 bg-white border rounded shadow-sm"
                                                                            >
                                                                                編集
                                                                            </button>
                                                                            <button
                                                                                onClick={() => handleDelete(sch.id)}
                                                                                className="text-xs text-red-600 hover:text-red-900 font-bold px-2 py-1 bg-white border rounded shadow-sm"
                                                                            >
                                                                                削除
                                                                            </button>
                                                                        </div>
                                                                    )}
                                                                </li>
                                                            );
                                                        })}
                                                    </ul>
                                                )}
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        )}

                    </div>

                </div>
            </div>

            {/* 編集モーダル */}
            {isEditing && (
                <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-lg max-w-md w-full p-6 shadow-xl">
                        <h3 className="text-lg font-bold text-gray-900 mb-4">スケジュール編集</h3>
                        <form onSubmit={handleUpdateSubmit}>
                            <div className="mb-3">
                                <label className="block text-xs font-medium text-gray-700">日付</label>
                                <input
                                    type="date"
                                    min={todayStr}
                                    value={data.date}
                                    onChange={e => setData('date', e.target.value)}
                                    className="mt-1 block w-full rounded-md border-gray-300 text-xs shadow-sm"
                                />
                                {errors.date && <div className="text-red-500 text-xs">{errors.date}</div>}
                            </div>
                            <div className="grid grid-cols-2 gap-2 mb-3">
                                <div>
                                    <label className="block text-xs font-medium text-gray-700">開始時間</label>
                                    <select
                                        value={data.start_time}
                                        onChange={e => {
                                            const newStartTime = e.target.value;
                                            setData(data => ({
                                                ...data,
                                                start_time: newStartTime,
                                                end_time: data.end_time <= newStartTime ? 
                                                    timeOptions[Math.min(timeOptions.indexOf(newStartTime) + 1, timeOptions.length - 1)] : 
                                                    data.end_time
                                            }));
                                        }}
                                        className="mt-1 block w-full rounded-md border-gray-300 text-xs shadow-sm"
                                    >
                                        {timeOptions.map(time => (
                                            <option key={time} value={time}>{time}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-700">終了時間</label>
                                    <select
                                        value={data.end_time}
                                        onChange={e => setData('end_time', e.target.value)}
                                        className="mt-1 block w-full rounded-md border-gray-300 text-xs shadow-sm"
                                    >
                                        {timeOptions
                                            .filter(time => time > data.start_time)
                                            .map(time => (
                                                <option key={time} value={time}>{time}</option>
                                            ))}
                                    </select>
                                </div>
                            </div>
                            {errors.start_time && <div className="text-red-500 text-xs mb-3">{errors.start_time}</div>}
                            {errors.end_time && <div className="text-red-500 text-xs mb-3">{errors.end_time}</div>}

                            <div className="mb-3">
                                <label className="block text-xs font-medium text-gray-700">カテゴリ</label>
                                <select
                                    value={data.category}
                                    onChange={e => setData('category', e.target.value)}
                                    className="mt-1 block w-full rounded-md border-gray-300 text-xs shadow-sm"
                                >
                                    <option value="仕事">仕事</option>
                                    <option value="プライベート">プライベート</option>
                                    <option value="重要">重要</option>
                                </select>
                            </div>
                            <div className="mb-3">
                                <label className="block text-xs font-medium text-gray-700">タイトル</label>
                                <input
                                    type="text"
                                    value={data.title}
                                    onChange={e => setData('title', e.target.value)}
                                    className="mt-1 block w-full rounded-md border-gray-300 text-xs shadow-sm"
                                />
                                {errors.title && <div className="text-red-500 text-xs">{errors.title}</div>}
                            </div>
                            <div className="mb-4">
                                <label className="block text-xs font-medium text-gray-700">内容</label>
                                <textarea
                                    value={data.content}
                                    onChange={e => setData('content', e.target.value)}
                                    className="mt-1 block w-full rounded-md border-gray-300 text-xs shadow-sm"
                                    rows="3"
                                ></textarea>
                            </div>
                            <div className="flex justify-end space-x-2">
                                <button
                                    type="button"
                                    onClick={() => setIsEditing(false)}
                                    className="bg-gray-300 text-gray-700 px-4 py-2 rounded-md text-xs font-bold hover:bg-gray-400"
                                >
                                    キャンセル
                                </button>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="bg-indigo-600 text-white px-4 py-2 rounded-md text-xs font-bold hover:bg-indigo-700"
                                >
                                    更新する
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}