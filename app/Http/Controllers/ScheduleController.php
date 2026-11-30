<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Schedule;
use App\Models\User;
use Inertia\Inertia;
use Illuminate\Support\Facades\Auth;
use Carbon\Carbon;

class ScheduleController extends Controller
{
    public function index(Request $request)
    {
        $user = Auth::user();

        // 1. 自分のスケジュール取得
        $mySchedules = Schedule::where('user_id', $user->id)->get();

        // 2. 他ユーザーのスケジュール（所属ごと・権限ごとに振り分け、または管理者の全件取得）
        $accessibleUsers = collect();

        if ($user->is_admin == 1) {
            $query = User::with('schedules');

            if ($request->filled('department')) {
                $query->where('department', $request->department);
            }
            if ($request->filled('role')) {
                $query->where('role', $request->role);
            }

            $allUsers = $query->get();

            foreach ($allUsers as $targetUser) {
                if ($targetUser->id === $user->id) {
                    continue;
                }
                $accessibleUsers->push([
                    'id' => $targetUser->id,
                    'name' => $targetUser->full_name,
                    'department' => $targetUser->department,
                    'role' => $targetUser->role,
                    'schedules' => $targetUser->schedules,
                ]);
            }
        } else {
            $allUsers = User::with('schedules')->get();

            foreach ($allUsers as $targetUser) {
                if ($targetUser->id === $user->id) {
                    continue;
                }

                $canView = false;
                $isSameDepartment = ($targetUser->department === $user->department);

                if ($user->role === 'Class_NA') {
                    if ($isSameDepartment) {
                        $canView = true;
                    }
                } elseif ($user->role === 'Class_K') {
                    if ($isSameDepartment && $targetUser->role !== 'Class_B') {
                        $canView = true;
                    }
                } elseif ($user->role === 'Class_B') {
                    if ($isSameDepartment) {
                        $canView = true;
                    }
                }

                if ($canView) {
                    $accessibleUsers->push([
                        'id' => $targetUser->id,
                        'name' => $targetUser->full_name,
                        'department' => $targetUser->department,
                        'role' => $targetUser->role,
                        'schedules' => $targetUser->schedules,
                    ]);
                }
            }
        }

        return Inertia::render('Schedule/Index', [
            'mySchedules' => $mySchedules,
            'accessibleUsers' => $accessibleUsers,
            'currentUser' => $user,
            'filters' => $request->only(['department', 'role']),
        ]);
    }

    public function store(Request $request)
    {
        // 常に日本時間（Asia/Tokyo）を基準に本日の日付と現在時刻を取得
        $today = Carbon::today('Asia/Tokyo')->toDateString();
        $currentTime = Carbon::now('Asia/Tokyo')->format('H:i');

        $validated = $request->validate([
            'date' => ['required', 'date', 'after_or_equal:' . $today],
            'start_time' => [
                'nullable',
                'string',
                'max:10',
                function ($attribute, $value, $fail) use ($request, $today, $currentTime) {
                    if ($request->date === $today && $value && $value < $currentTime) {
                        $fail('本日の場合、現在時刻より前の開始時間は指定できません。');
                    }
                },
            ],
            'end_time' => 'nullable|string|max:10|after:start_time',
            'category' => 'required|string|max:50',
            'title' => 'required|string|max:255',
            'content' => 'nullable|string',
        ], [
            'date.after_or_equal' => '過去の日付のスケジュールは登録できません。',
            'end_time.after' => '終了時間は開始時間より後の時間を指定してください。',
        ]);

        $validated['user_id'] = Auth::id();
        $validated['is_recurring'] = false;

        Schedule::create($validated);

        return redirect()->back()->with('success', 'スケジュールを登録しました。');
    }

    public function update(Request $request, Schedule $schedule)
    {
        $user = Auth::user();

        if ($user->id !== $schedule->user_id && $user->is_admin != 1) {
            $owner = User::find($schedule->user_id);
            $isSameDept = ($owner->department === $user->department);

            $allowed = false;
            if ($user->role === 'Class_K' && $isSameDept && $owner->role !== 'Class_B') {
                $allowed = true;
            } elseif ($user->role === 'Class_B' && $isSameDept) {
                $allowed = true;
            }

            if (!$allowed) {
                abort(403, 'このスケジュールを編集する権限がありません。');
            }
        }

        // 常に日本時間（Asia/Tokyo）を基準に本日の日付と現在時刻を取得
        $today = Carbon::today('Asia/Tokyo')->toDateString();
        $currentTime = Carbon::now('Asia/Tokyo')->format('H:i');

        $validated = $request->validate([
            'date' => ['required', 'date', 'after_or_equal:' . $today],
            'start_time' => [
                'nullable',
                'string',
                'max:10',
                function ($attribute, $value, $fail) use ($request, $today, $currentTime) {
                    if ($request->date === $today && $value && $value < $currentTime) {
                        $fail('本日の場合、現在時刻より前の開始時間は指定できません。');
                    }
                },
            ],
            'end_time' => 'nullable|string|max:10|after:start_time',
            'category' => 'required|string|max:50',
            'title' => 'required|string|max:255',
            'content' => 'nullable|string',
        ], [
            'date.after_or_equal' => '過去の日付のスケジュールには変更できません。',
            'end_time.after' => '終了時間は開始時間より後の時間を指定してください。',
        ]);

        $schedule->update($validated);

        return redirect()->back()->with('success', 'スケジュールを更新しました。');
    }

    public function destroy(Schedule $schedule)
    {
        $user = Auth::user();

        if ($user->id !== $schedule->user_id && $user->is_admin != 1) {
            $owner = User::find($schedule->user_id);
            $isSameDept = ($owner->department === $user->department);

            $allowed = false;
            if ($user->role === 'Class_K' && $isSameDept && $owner->role !== 'Class_B') {
                $allowed = true;
            } elseif ($user->role === 'Class_B' && $isSameDept) {
                $allowed = true;
            }

            if (!$allowed) {
                abort(403, 'このスケジュールを削除する権限がありません。');
            }
        }

        $schedule->delete();

        return redirect()->back()->with('success', 'スケジュールを削除しました。');
    }
}