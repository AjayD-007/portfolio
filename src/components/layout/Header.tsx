"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useEffect, useState } from "react";
import { Eye } from "lucide-react";
import { Container } from "@/components/layout/Container";
import { Card } from "@/components/ui/Card";
import { Text } from "@/components/ui/Typography";

export function Header() {
  const pathname = usePathname();
  const [viewCount, setViewCount] = useState<number | null>(null);
  const [viewsFailed, setViewsFailed] = useState(false);

  useEffect(() => {
    fetch('/api/views', { method: 'POST' })
      // Rate limited: the count can still be read without recording a view
      .then((res) => (res.status === 429 ? fetch('/api/views') : res))
      .then((res) => {
        if (!res.ok) throw new Error(`Views request failed: ${res.status}`);
        return res.json();
      })
      .then((data) => setViewCount(data.views))
      .catch((err) => {
        console.error('Error fetching views:', err);
        setViewsFailed(true);
      });
  }, []);

  const isImmersivePage = pathname === '/math/non-euclidean-world' || pathname === '/math/fractals' || pathname === '/math/equation-evolver' || pathname === '/math/llm/micronet';

  const navLinks = [
    { name: "Blogs", href: "/blogs" },
    { name: "Math", href: "/math" },
  ];

  return (
    <header className={`w-full z-50 pointer-events-auto ${isImmersivePage ? 'fixed top-0 left-0' : 'relative'}`}>
      <Container maxWidth="7xl">
        <Card variant="nav">
          <div className="flex items-center gap-4 md:gap-8">
            <Link href="/" className="block">
              <Image src="/icon-192.png" alt="AD Logo" width={40} height={40} className="rounded-lg" priority />
            </Link>
            <nav className="flex items-center gap-3 md:gap-6">
              {navLinks.map((link) => (
                <Link
                  key={link.name}
                  href={link.href}
                  className={`transition-colors ${
                    pathname === link.href 
                      ? "text-black dark:text-white" 
                      : "text-gray-500 hover:text-black dark:text-gray-400 dark:hover:text-white"
                  }`}
                >
                  <Text variant="label" className="!font-bold">{link.name}</Text>
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex-1"></div>
          <div className="flex items-center gap-2 md:gap-4">
            {viewCount !== null ? (
              <div
                className="flex items-center gap-1.5 md:gap-2 text-xs md:text-sm font-medium text-black dark:text-white bg-black/5 dark:bg-white/10 backdrop-blur-md px-2.5 md:px-4 py-1.5 md:py-3 rounded-full border border-black/10 dark:border-white/20 transition-all duration-500 animate-in fade-in zoom-in-95 hover:scale-105"
                title="Unique Views"
              >
                <Eye className="w-4 h-4 md:w-5 md:h-5" />
                <span>{viewCount.toLocaleString()}</span>
              </div>
            ) : viewsFailed ? null : (
               <div
                className="flex items-center gap-1.5 md:gap-2 text-xs md:text-sm font-medium bg-black/5 dark:bg-white/10 backdrop-blur-md px-2.5 md:px-4 py-1.5 md:py-3 rounded-full border border-black/10 dark:border-white/20 animate-pulse"
                aria-hidden="true"
              >
                <Eye className="w-4 h-4 md:w-5 md:h-5 text-black/20 dark:text-white/20" />
                <div className="w-8 h-4 rounded bg-black/10 dark:bg-white/20"></div>
              </div>
            )}
            <ThemeToggle />
          </div>
        </Card>
      </Container>
    </header>
  );
}
