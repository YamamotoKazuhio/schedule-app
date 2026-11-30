<?php

use App\Http\Controllers\ProfileController;
use App\Http\Controllers\ScheduleController;
use App\Http\Controllers\UserController;
use App\Models\User;
use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;
use Illuminate\Http\Request;
use Inertia\Inertia;

// --- 未認証時のフォールバック用 login ルート ---
Route::get('/login', function () {
    return redirect('http://18.182.179.224/')
        ->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
        ->header('Pragma', 'no-cache');
})->name('login');

// --- ログアウト処理 ---
Route::match(['get', 'post'], '/logout', function (Request $request) {
    Auth::guard('web')->logout();

    $request->session()->invalidate();
    $request->session()->regenerateToken();

    $targetUrl = 'http://18.182.179.224/';

    return Inertia::location($targetUrl);
})->name('logout');

// トップページ
Route::get('/', function () {
    if (!Auth::check()) {
        return redirect('http://18.182.179.224/')
            ->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
            ->header('Pragma', 'no-cache')
            ->header('Expires', 'Sat, 26 Jul 1997 05:00:00 GMT');
    }

    return Inertia::render('Welcome', [
        'canLogin' => Route::has('login'),
        'canRegister' => Route::has('register'),
        'laravelVersion' => Application::VERSION,
        'phpVersion' => PHP_VERSION,
    ])
    ->toResponse(request())
    ->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
    ->header('Pragma', 'no-cache')
    ->header('Expires', 'Sat, 26 Jul 1997 05:00:00 GMT');
});

// --- ダッシュボード：未認証なら親ポータルへ弾き、キャッシュを持たせない ---
Route::get('/dashboard', function (Request $request) {
    if (!Auth::check()) {
        return redirect('http://18.182.179.224/')
            ->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
            ->header('Pragma', 'no-cache')
            ->header('Expires', 'Sat, 26 Jul 1997 05:00:00 GMT');
    }

    $response = (new ScheduleController)->index($request);

    if ($response instanceof \Symfony\Component\HttpFoundation\Response) {
        return $response
            ->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
            ->header('Pragma', 'no-cache')
            ->header('Expires', 'Sat, 26 Jul 1997 05:00:00 GMT');
    }

    return $response;
})->middleware(['auth'])->name('dashboard');

// --- SSO自動ログイン用エンドポイント ---
Route::get('/sso-login', function (Request $request) {
    $email = $request->query('email');
    $expires = $request->query('expires');
    $signature = $request->query('signature');

    if (!$expires || now()->timestamp > (int)$expires) {
        abort(403, 'SSO URL has expired.');
    }

    $appKey = env('PARENT_APP_KEY', config('app.key'));
    $expectedSignature = hash_hmac('sha256', $email . $expires, $appKey);

    if (!hash_equals($expectedSignature, (string)$signature)) {
        abort(403, 'Invalid signature.');
    }

    $user = User::where('email', $email)->first();

    if (!$user) {
        $user = User::create([
            'name' => explode('@', $email)[0],
            'email' => $email,
            'password' => bcrypt(str()->random(16)),
        ]);
    }

    Auth::login($user);
    $request->session()->regenerate();

    return redirect()->route('dashboard')
        ->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
        ->header('Pragma', 'no-cache');
})->name('sso.login');

// スケジュール管理の認証済みルート
Route::middleware(['auth'])->group(function () {
    Route::get('/schedules', [ScheduleController::class, 'index'])->name('schedules.index');
    Route::post('/schedules', [ScheduleController::class, 'store'])->name('schedules.store');
    Route::put('/schedules/{schedule}', [ScheduleController::class, 'update'])->name('schedules.update');
    Route::delete('/schedules/{schedule}', [ScheduleController::class, 'destroy'])->name('schedules.destroy');
});

// 管理者ページ・機能
Route::middleware(['auth'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('/', function () {
        /** @var User $user */
        $user = Auth::user();

        if (!$user->is_admin) {
            abort(403, '権限がありません。');
        }

        return Inertia::render('Admin/Index');
    })->name('index');

    Route::get('/users', [UserController::class, 'index'])->name('users.index');
    Route::post('/users', [UserController::class, 'store'])->name('users.store');
    Route::put('/users/{user}', [UserController::class, 'update'])->name('users.update');
    Route::delete('/users/{user}', [UserController::class, 'destroy'])->name('users.destroy');
});

// プロフィール関連
Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});