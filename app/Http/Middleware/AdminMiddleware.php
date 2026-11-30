<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Illuminate\Support\Facades\Auth;

class AdminMiddleware
{
    public function handle(Request $request, Closure $closure): Response
    {
        // ログインしており、かつ is_admin が 1 の場合のみ許可
        if (Auth::check() && Auth::user()->is_admin == 1) {
            return $closure($request);
        }

        abort(403, 'アクセス権限がありません。');
    }
}