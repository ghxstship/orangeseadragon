import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

/**
 * PATCH /api/account/profile
 * Update the authenticated user's profile.
 * SSOT: All profile mutations route through this API — no direct Supabase in UI.
 */
export async function PATCH(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const firstName = typeof body.firstName === 'string' ? body.firstName.trim() : '';
    const lastName = typeof body.lastName === 'string' ? body.lastName.trim() : '';
    const fullName = [firstName, lastName].filter(Boolean).join(' ');
    const avatarUrl = typeof body.avatar === 'string' ? body.avatar.trim() : '';
    const jobTitle = typeof body.jobTitle === 'string' ? body.jobTitle.trim() : '';
    const bio = typeof body.bio === 'string' ? body.bio.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';

    // Update auth metadata
    await supabase.auth.updateUser({
      data: {
        full_name: fullName || undefined,
        job_title: jobTitle || undefined,
        bio: bio || undefined,
        phone: phone || undefined,
        theme: body.theme || undefined,
        timezone: body.timezone || undefined,
        date_format: body.date_format || undefined,
      },
    });

    // Update users table
    const { error: updateError } = await supabase
      .from('users')
      .update({
        full_name: fullName || undefined,
        first_name: firstName || null,
        last_name: lastName || null,
        job_title: jobTitle || null,
        bio: bio || null,
        phone: phone || null,
        avatar_url: avatarUrl || null,
      })
      .eq('id', user.id);

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (_err) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
