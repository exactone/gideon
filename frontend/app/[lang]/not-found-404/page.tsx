import { notFound } from "next/navigation";

/**
 * proxy.ts 把不存在的路徑改寫到這裡：prerender 時就呼叫 notFound()，
 * 回應在串流開始前已確定，因此 HTTP 狀態碼是 404（內容頁內呼叫 notFound() 只能回 200）。
 */
export default function NotFoundRoute(): never {
  notFound();
}
