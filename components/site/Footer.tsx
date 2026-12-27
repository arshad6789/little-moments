import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-sand">
      <div className="mx-auto flex max-w-[76rem] flex-col gap-4 px-5 py-10 text-bark sm:flex-row sm:items-end sm:justify-between lg:px-8">
        <div className="max-w-xl">
          <p className="font-display text-2xl text-ink">Little Moments</p>
          <p className="mt-1 text-[0.95rem]">An independent project, not affiliated with Fujifilm or Polaroid. Instax and Polaroid are trademarks of their owners.</p>
        </div>
        <nav aria-label="Footer" className="-ml-2 flex flex-wrap gap-x-2">
          {[["/studio", "Studio"], ["/templates", "Templates"], ["/scrapbook", "Scrapbook"], ["/book", "Book"], ["/about", "About"]].map(([h, n]) => (
            <Link key={h} href={h} className="flex min-h-11 items-center px-2 underline-offset-4 hover:underline">{n}</Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
