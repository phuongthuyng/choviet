import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto grid max-w-6xl justify-items-center gap-3 px-4 py-20 text-center">
      <h1 className="text-xl font-bold">Không tìm thấy trang này</h1>
      <p className="text-ink-soft">Sản phẩm có thể đã ngừng bán hoặc đường dẫn bị sai.</p>
      <Link href="/" className="font-semibold text-brand">
        Về trang chủ
      </Link>
    </div>
  );
}
