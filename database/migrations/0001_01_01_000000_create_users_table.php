<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->string('employee_number')->unique()->nullable();
            $table->string('name'); // ユーザー名（ログインID等）
            $table->string('full_name'); // 氏名[cite: 2]
            $table->string('email')->unique(); // メールアドレス
            $table->timestamp('email_verified_at')->nullable();
            $table->string('password'); // パスワード
            $table->string('department', 50); // 所属（システム部、総務部、営業部、開発部、製造部）
            $table->tinyInteger('is_admin')->default(0); // 権限（システム部：1、その他：0）
            $table->string('role', 50)->default('Class_NA'); // ロール（Class_NA, Class_K, Class_B）
            $table->rememberToken();
            $table->timestamps();
        });

        Schema::create('password_reset_tokens', function (Blueprint $table) {
            $table->string('email')->primary();
            $table->string('token');
            $table->timestamp('created_at')->nullable();
        });

        Schema::create('sessions', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->foreignId('user_id')->nullable()->index();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->longText('payload');
            $table->integer('last_activity')->index();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('users');
        Schema::dropIfExists('password_reset_tokens');
        Schema::dropIfExists('sessions');
    }
};