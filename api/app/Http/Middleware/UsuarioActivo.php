<?php

declare(strict_types=1);
namespace App\Http\Middleware;
use App\Exceptions\ApiException;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
final class UsuarioActivo {
    public function handle(Request $request, Closure $next): Response {
        $id=auth('api')->id();
        if(!$id) throw ApiException::make('No autenticado',401);
        if(!\Illuminate\Support\Facades\DB::table('usuarios')->where(['id'=>$id,'activo'=>1])->exists()) throw ApiException::make('Usuario inactivo',403);
        return $next($request);
    }
}
