import { NextResponse } from 'next/server';
import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';

const execAsync = promisify(exec);
export const revalidate = 0;

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const channel = searchParams.get('channel') || '';
    const status = searchParams.get('status') || '';
    const search = searchParams.get('search') || '';
    const limit = searchParams.get('limit') || '50';

    const backendDir = path.resolve(process.cwd(), '../backend');
    
    let cmd = `uv run python scripts/manage_call_analytics.py --action summary --limit ${limit}`;
    if (channel) cmd += ` --channel "${channel.replace(/"/g, '\\"')}"`;
    if (status) cmd += ` --status "${status.replace(/"/g, '\\"')}"`;
    if (search) cmd += ` --search "${search.replace(/"/g, '\\"')}"`;

    const { stdout } = await execAsync(cmd, { cwd: backendDir });
    const data = JSON.parse(stdout);

    return NextResponse.json({ success: true, ...data });
  } catch (error: any) {
    console.error('API /api/analytics GET error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to fetch call analytics metrics.' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const status = body.status || 'SUCCESS';
    const channel = body.channel || 'Browser';
    const failureCategory = body.failure_category || body.failureCategory || '';
    const successOutcome = body.success_outcome || body.successOutcome || '';
    const summary = body.summary || 'Simulated call execution test.';
    const duration = body.duration || 35;
    const toolsUsed = body.tools_used || body.toolsUsed || '[]';
    const callerId = body.caller_id || body.callerId || 'Browser Caller';

    const backendDir = path.resolve(process.cwd(), '../backend');
    
    let cmd = `uv run python scripts/manage_call_analytics.py --action add_test_call --status "${status}" --channel "${channel}" --duration ${duration} --summary "${summary.replace(/"/g, '\\"')}" --caller-id "${callerId.replace(/"/g, '\\"')}"`;
    
    if (failureCategory) cmd += ` --failure-category "${failureCategory.replace(/"/g, '\\"')}"`;
    if (successOutcome) cmd += ` --success-outcome "${successOutcome.replace(/"/g, '\\"')}"`;
    if (toolsUsed) cmd += ` --tools-used '${JSON.stringify(toolsUsed)}'`;

    const { stdout } = await execAsync(cmd, { cwd: backendDir });
    const data = JSON.parse(stdout);

    return NextResponse.json(data);
  } catch (error: any) {
    console.error('API /api/analytics POST error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to record call log.' },
      { status: 500 }
    );
  }
}
