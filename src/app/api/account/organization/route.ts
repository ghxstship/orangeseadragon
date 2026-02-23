import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

/**
 * PATCH /api/account/organization
 * Update the authenticated user's organization settings.
 * SSOT: All org mutations route through this API — no direct Supabase in UI.
 */
export async function PATCH(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const orgId = user.user_metadata?.organization_id;
    if (!orgId) {
      return NextResponse.json({ error: 'No organization found' }, { status: 400 });
    }

    const body = await request.json();
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const website = typeof body.website === 'string' ? body.website.trim() : '';
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    const industry = typeof body.industry === 'string' ? body.industry.trim() : '';
    const companySize = typeof body.size === 'string' ? body.size.trim() : '';

    const { error: updateError } = await supabase
      .from('organizations')
      .update({
        website: website || null,
        description: description || null,
        industry: industry || null,
        company_size: companySize || null,
        ...(name ? { name } : {}),
      })
      .eq('id', orgId);

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (_err) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
