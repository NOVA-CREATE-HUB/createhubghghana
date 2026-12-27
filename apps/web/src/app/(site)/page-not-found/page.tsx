import { notFound } from "next/navigation";

/**
 * Target of the proxy's rewrite for addresses that don't exist. notFound()
 * runs while this route is prerendered, so it is built as a real 404 and the
 * visitor gets status 404 with the site's not-found page. (A notFound() inside
 * a streamed page can only show the not-found page with status 200.)
 */
export default function PageNotFound() {
  notFound();
}
