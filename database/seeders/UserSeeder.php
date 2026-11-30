<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // 初期パスワードのハッシュ化（設計書の初期値: Passw0rd!）
        $defaultPassword = Hash::make('Passw0rd!');

        // 1. ご指定の必須ユーザー（システム部 / is_admin = 1）
        User::create([
            'employee_number' => 'EMP0001',
            'name' => 'admin_user',
            'full_name' => 'システム 管理者',
            'email' => 'admin@example.com',
            'password' => $defaultPassword,
            'department' => 'システム部',
            'is_admin' => 1,
            'role' => 'Class_B', // 部長職相当など
        ]);

        User::create([
            'employee_number' => 'EMP0002',
            'name' => 'test_user',
            'full_name' => 'Test User',
            'email' => 'test@example.com',
            'password' => $defaultPassword,
            'department' => 'システム部',
            'is_admin' => 1,
            'role' => 'Class_NA',
        ]);

        // 2. 各部署ごとの定義
        $departments = [
            'システム部' => ['code' => 'SYS', 'isAdmin' => 1],
            '総務部'     => ['code' => 'SOM', 'isAdmin' => 0],
            '営業部'     => ['code' => 'EIG', 'isAdmin' => 0],
            '開発部'     => ['code' => 'KAI', 'isAdmin' => 0],
            '製造部'     => ['code' => 'SEI', 'isAdmin' => 0],
        ];

        $empSeq = 3; // 既に使用したEMP0001, EMP0002に続く連番

        foreach ($departments as $deptName => $deptInfo) {
            // すでに作成済みのシステム部は、残りの人数（10 - 2 = 8人）を生成
            // その他の部署は10人全員を生成
            $startNum = ($deptName === 'システム部') ? 3 : 1;
            $endNum = 10;

            for ($i = $startNum; $i <= $endNum; $i++) {
                // 社員番号 (例: SYS001, SOM005 など)
                $empNumber = sprintf('EMP%04d', $empSeq++);

                // 役割の割り当て: 
                // i = 1 -> Class_B (B級職)
                // i = 2 -> Class_K (K級職)
                // i >= 3 -> Class_NA (一般職)
                if ($i === 1) {
                    $role = 'Class_B';
                    $roleSuffix = '_b';
                    $fullNameRole = ' 部長';
                } elseif ($i === 2) {
                    $role = 'Class_K';
                    $roleSuffix = '_k';
                    $fullNameRole = ' 係長';
                } else {
                    $role = 'Class_NA';
                    $roleSuffix = '_na' . $i;
                    $fullNameRole = ' 一般' . $i;
                }

                // ログインID（name）とメールアドレスの生成
                $name = strtolower($deptInfo['code']) . $roleSuffix;
                $email = strtolower($deptInfo['code']) . $roleSuffix . '@example.com';

                // すでに同名が存在する場合の重複回避
                if (User::where('name', $name)->exists()) {
                    continue;
                }

                User::create([
                    'employee_number' => $empNumber,
                    'name' => $name,
                    'full_name' => $deptName . $fullNameRole,
                    'email' => $email,
                    'password' => $defaultPassword,
                    'department' => $deptName,
                    'is_admin' => $deptInfo['isAdmin'], // システム部のみ1、他は0
                    'role' => $role,
                ]);
            }
        }
    }
}