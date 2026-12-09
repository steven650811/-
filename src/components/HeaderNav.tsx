interface HeaderNavProps {
  onSelectRecommended: () => void;
  onJumpSaved: () => void;
}

export function HeaderNav({
  onSelectRecommended,
  onJumpSaved,
}: HeaderNavProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-[#E2DFD7] bg-[#F8F7F3]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-[1360px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <a
          href="#top"
          className="font-serif text-lg font-bold tracking-tight text-[#181A18] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B4332]"
        >
          北北基桃宜步道誌
        </a>

        <nav
          aria-label="主導覽"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#5A615B]"
        >
          <a
            href="#explorer"
            className="hover:text-[#181A18] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            步道探索
          </a>
          <a
            href="#difficulty-guide"
            className="hover:text-[#181A18] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            分齡難度
          </a>
          <a
            href="#map-section"
            className="hover:text-[#181A18] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            互動地圖
          </a>
          <a
            href="#weather-panel"
            className="hover:text-[#181A18] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            即時天氣
          </a>
          <button
            type="button"
            onClick={onJumpSaved}
            className="hover:text-[#181A18] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            我的收藏
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onSelectRecommended}
            className="rounded-lg bg-[#1B4332] px-4 py-2 text-xs sm:text-sm font-medium text-white transition-colors duration-150 hover:bg-[#143326] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332]"
          >
            探索今日推薦
          </button>
        </div>
      </div>
    </header>
  );
}
