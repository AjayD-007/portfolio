import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  // Outside local development the caller must send the secret set in REVALIDATE_SECRET.
  const secret = process.env.REVALIDATE_SECRET;
  const isDev = process.env.NODE_ENV === 'development';
  if (!isDev && (!secret || request.headers.get('x-revalidate-secret') !== secret)) {
    return NextResponse.json({ message: 'Invalid secret' }, { status: 401 });
  }

  try {
    // Revalidate the main blogs list
    revalidatePath('/blogs');
    
    // Revalidate all individual blog post pages generated via generateStaticParams
    revalidatePath('/blogs/[slug]', 'page');

    return NextResponse.json({ revalidated: true, now: Date.now() });
  } catch (err) {
    console.error('Error revalidating:', err);
    return NextResponse.json({ message: 'Error revalidating' }, { status: 500 });
  }
}
