import { NextRequest, NextResponse } from 'next/server'

export function proxy(req: NextRequest) {
  if (process.env.FRUITCOUNT_ENABLE_DEMO_AUTH === 'true') return NextResponse.next()
  return new NextResponse('Chức năng tài khoản demo đã tắt trên bản triển khai. FruitCount không yêu cầu đăng nhập; mở /playground.',
    { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } })
}
export const config = { matcher: ['/auth/:path*', '/admin/:path*', '/dashboard/:path*'] }
