import { Menu, X } from 'lucide-react';
import { useState } from 'react';

export type ActiveRoute = 'home' | 'detail' | 'compare' | 'admin';

interface NavbarProps {
  activeRoute: ActiveRoute;
  compareCount: number;
  wishlistCount: number;
  onNavigate: (route: ActiveRoute, sectionId?: string) => void;
  onOpenWishlist: () => void;
}

export function Navbar({
  activeRoute,
  compareCount,
  wishlistCount,
  onNavigate,
  onOpenWishlist,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (route: ActiveRoute, sectionId?: string) => {
    setMobileOpen(false);
    onNavigate(route, sectionId);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0C0D10]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-6 py-4">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home', 'hero-section')}
          className="font-display text-lg font-bold tracking-wider text-zinc-100 whitespace-nowrap shrink-0 hover:text-orange-400 transition-colors cursor-pointer"
        >
          KUROGARAGE
        </button>

        {/* Zone 2: 4 Single-line Navigation Links */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-400"
        >
          <button
            type="button"
            onClick={() => handleNav('home', 'hero-section')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-zinc-100 cursor-pointer ${
              activeRoute === 'home' ? 'text-zinc-100' : ''
            }`}
          >
            Beranda
          </button>
          <button
            type="button"
            onClick={() => handleNav('home', 'katalog-section')}
            className="whitespace-nowrap shrink-0 transition-colors hover:text-zinc-100 cursor-pointer"
          >
            Katalog
          </button>
          <button
            type="button"
            onClick={() => handleNav('compare')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-zinc-100 tabular-nums cursor-pointer ${
              activeRoute === 'compare' ? 'text-orange-400' : ''
            }`}
          >
            Komparasi ({compareCount})
          </button>
          <button
            type="button"
            onClick={() => handleNav('admin')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-zinc-100 cursor-pointer ${
              activeRoute === 'admin' ? 'text-orange-400' : ''
            }`}
          >
            Admin CMS
          </button>
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenWishlist}
            className="hidden md:inline-flex items-center justify-center rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-orange-400 whitespace-nowrap shrink-0 tabular-nums cursor-pointer"
          >
            Wishlist ({wishlistCount})
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            aria-expanded={mobileOpen}
            className="inline-flex md:hidden items-center justify-center rounded-lg border border-white/10 p-2 text-zinc-200 hover:bg-white/5"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#121419] px-6 py-4 md:hidden">
          <nav aria-label="Navigasi seluler" className="flex flex-col gap-3 text-sm">
            <button
              type="button"
              onClick={() => handleNav('home', 'hero-section')}
              className="py-2 text-left text-zinc-200 hover:text-orange-400"
            >
              Beranda
            </button>
            <button
              type="button"
              onClick={() => handleNav('home', 'katalog-section')}
              className="py-2 text-left text-zinc-200 hover:text-orange-400"
            >
              Katalog
            </button>
            <button
              type="button"
              onClick={() => handleNav('compare')}
              className="py-2 text-left text-zinc-200 hover:text-orange-400 tabular-nums"
            >
              Komparasi ({compareCount})
            </button>
            <button
              type="button"
              onClick={() => handleNav('admin')}
              className="py-2 text-left text-zinc-200 hover:text-orange-400"
            >
              Admin CMS
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenWishlist();
              }}
              className="mt-1 rounded-lg bg-orange-500 px-4 py-2.5 text-center text-sm font-semibold text-zinc-950"
            >
              Wishlist ({wishlistCount})
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
