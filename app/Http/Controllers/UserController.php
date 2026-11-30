<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;

class UserController extends Controller
{
    /**
     * ユーザー一覧・検索画面
     */
    public function index(Request $request)
    {
        $query = User::query();

        // 検索条件の適用（ユーザー名、氏名、メールアドレス、所属、ロール等）
        if ($request->filled('name')) {
            $query->where('name', 'like', '%' . $request->name . '%');
        }
        if ($request->filled('full_name')) {
            $query->where('full_name', 'like', '%' . $request->full_name . '%');
        }
        if ($request->filled('department')) {
            $query->where('department', $request->department);
        }
        if ($request->filled('role')) {
            $query->where('role', $request->role);
        }

        $users = $query->orderBy('id', 'desc')->get();

        return Inertia::render('Admin/Users/Index', [
            'users' => $users,
            'filters' => $request->only(['name', 'full_name', 'department', 'role']),
        ]);
    }

    /**
     * ユーザー新規登録
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'full_name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'department' => 'required|string|max:50', // システム部、総務部、営業部、開発部、製造部
            'is_admin' => 'required|boolean',
            'role' => 'required|string|max:50', // Class_NA, Class_K, Class_B[cite: 2]
        ]);

        // 初期パスワードのハッシュ化（設計書の初期値: Passw0rd!）[cite: 2]
        $validated['password'] = Hash::make('Passw0rd!');

        User::create($validated);

        return redirect()->route('admin.users.index')->with('success', 'ユーザーを登録しました。');
    }

    /**
     * ユーザー情報更新
     */
    public function update(Request $request, User $user)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'full_name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users,email,' . $user->id,
            'department' => 'required|string|max:50',
            'is_admin' => 'required|boolean',
            'role' => 'required|string|max:50',
        ]);

        // パスワードがリクエストに含まれている場合のみ更新
        if ($request->filled('password')) {
            $validated['password'] = Hash::make($request->password);
        }

        $user->update($validated);

        return redirect()->route('admin.users.index')->with('success', 'ユーザー情報を更新しました。');
    }

    /**
     * ユーザー削除
     */
    public function destroy(User $user)
    {
        // 自分自身の削除を防ぐなどの安全対策
        if ($user->id === auth()->id()) {
            return redirect()->back()->with('error', '自分自身を削除することはできません。');
        }

        $user->delete();

        return redirect()->route('admin.users.index')->with('success', 'ユーザーを削除しました。');
    }
}