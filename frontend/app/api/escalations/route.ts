import { NextResponse } from 'next/server';
import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';

const execAsync = promisify(exec);
export const revalidate = 0;

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status') || '';

    const backendDir = path.resolve(process.cwd(), '../backend');
    const statusFlag = status ? `--status "${status}"` : '';
    const cmd = `uv run python scripts/manage_escalations.py --action list ${statusFlag}`;

    const { stdout } = await execAsync(cmd, { cwd: backendDir });
    const data = JSON.parse(stdout);

    return NextResponse.json(data);
  } catch (error: any) {
    console.error('API /api/escalations GET error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to fetch escalation tickets.' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const ticketId = body.ticket_id || body.ticketId;
    const status = body.status || 'RESOLVED';
    const notes = body.notes || 'Updated via supervisor dashboard';
    const triggerCallback = body.trigger_callback || body.triggerCallback;

    if (!ticketId) {
      return NextResponse.json({ success: false, error: 'ticket_id is required' }, { status: 400 });
    }

    const backendDir = path.resolve(process.cwd(), '../backend');
    const callbackFlag = triggerCallback ? '--callback' : '';
    const cmd = `uv run python scripts/manage_escalations.py --action update --ticket-id "${ticketId}" --status "${status}" --notes "${notes.replace(/"/g, '\\"')}" ${callbackFlag}`;

    const { stdout } = await execAsync(cmd, { cwd: backendDir });
    const data = JSON.parse(stdout);

    return NextResponse.json(data);
  } catch (error: any) {
    console.error('API /api/escalations POST error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to update escalation ticket.' },
      { status: 500 }
    );
  }
}
