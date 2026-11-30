<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('schedules', function (Blueprint $table) {
            $table->id(); // 主キー
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade'); // 予定を登録したユーザーID
            $table->date('date'); // 予定の日付
            $table->string('category', 50); // カテゴリ（private: プライベート, work: 仕事, important: 重要）
            $table->tinyInteger('is_recurring')->default(0); // 繰り返しの有無（0: なし, 1: あり）
            $table->integer('recurring_count')->nullable(); // 繰り返す回数
            $table->string('title'); // タイトル
            $table->text('content')->nullable(); // 内容
            $table->timestamps(); // 登録・更新日時
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('schedules');
    }
};
