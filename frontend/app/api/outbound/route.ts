import { NextResponse } from 'next/server';
import { AccessToken, type AccessTokenOptions, type VideoGrant } from 'livekit-server-sdk';
import { RoomConfiguration } from '@livekit/protocol';
import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';

const execAsync = promisify(exec);

const API_KEY = process.env.LIVEKIT_API_KEY;
const API_SECRET = process.env.LIVEKIT_API_SECRET;
const LIVEKIT_URL = process.env.LIVEKIT_URL;
const AGENT_NAME = process.env.AGENT_NAME || 'finsaathi';

const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID || '';
const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN || '';
const TWILIO_PHONE_NUMBER = process.env.TWILIO_PHONE_NUMBER || '';

export const revalidate = 0;

export async function POST(req: Request) {
  try {
    if (!LIVEKIT_URL || !API_KEY || !API_SECRET) {
      throw new Error('LiveKit credentials missing in environment variables.');
    }

    const body = await req.json().catch(() => ({}));
    const recipientName = body.recipient_name || 'Dhruva Wani';
    const phoneNumber = body.phone_number || 'sip:youngauraa@sip.linphone.org';
    const schemeName = body.scheme_name || 'PM Mudra Loan';
    const deadlineDate = body.deadline_date || 'Friday';
    const mode = body.mode || 'simulated';

    const accountSid = body.account_sid || TWILIO_ACCOUNT_SID;
    const twilioPhoneNumber = body.twilio_phone_number || TWILIO_PHONE_NUMBER;

    const callId = `outbound_${Math.floor(100000 + Math.random() * 900000)}`;

    // Handle Linphone / LiveKit SIP Outbound Call Mode
    if (mode === 'linphone' || mode === 'sip') {
      try {
        const backendDir = path.resolve(process.cwd(), '../backend');
        const cleanSip = phoneNumber.replace(/^sip:/, '').replace(/@.*$/, '');

        const cmd = `uv run python scripts/make_outbound_call.py --phone "${cleanSip}" --name "${recipientName}" --scheme "${schemeName}" --mode "sip"`;
        console.log('Executing Linphone SIP Outbound Command:', cmd);

        const { stdout } = await execAsync(cmd, { cwd: backendDir });

        return NextResponse.json({
          success: true,
          mode: 'linphone',
          call_id: callId,
          sip_target: cleanSip,
          output: stdout,
          message: `Linphone SIP call dispatched to '${cleanSip}'! Check your Linphone app for the incoming call ring.`,
        });
      } catch (sipError: any) {
        console.error('Linphone SIP dispatch error:', sipError);
        return NextResponse.json({
          success: false,
          status: 'FAILED',
          message: sipError?.stderr || sipError?.message || 'Failed to dispatch Linphone SIP call.',
        }, { status: 500 });
      }
    }

    // Handle real Twilio Outbound Call mode
    if (mode === 'twilio') {
      const authHeader = 'Basic ' + Buffer.from(`${accountSid}:${TWILIO_AUTH_TOKEN}`).toString('base64');
      const webhookUrl = 'https://webhooks.twilio.com/v1/Voice/Template/voice_speech_recognition';

      const twilioParams = new URLSearchParams({
        To: phoneNumber,
        From: twilioPhoneNumber,
        Url: webhookUrl,
      });

      const twilioRes = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Calls.json`,
        {
          method: 'POST',
          headers: {
            Authorization: authHeader,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: twilioParams.toString(),
        }
      );

      const twilioData = await twilioRes.json();

      if (!twilioRes.ok) {
        return NextResponse.json(
          {
            success: false,
            status: 'FAILED',
            message: twilioData.message || `Twilio call failed (Code ${twilioData.code})`,
            twilio_error: twilioData,
          },
          { status: twilioRes.status }
        );
      }

      return NextResponse.json({
        success: true,
        mode: 'twilio',
        call_id: callId,
        twilio_sid: twilioData.sid,
        status: twilioData.status || 'queued',
        phone_number: phoneNumber,
        recipient_name: recipientName,
        message: `Twilio outbound call placed to ${phoneNumber}! Call SID: ${twilioData.sid}`,
      });
    }

    // Default Interactive Web Session Mode
    const roomName = `outbound_room_${callId}`;
    const participantName = recipientName;
    const participantIdentity = `outbound_recipient_${callId}`;

    const roomConfig = RoomConfiguration.fromJson(
      { agents: [{ agentName: AGENT_NAME }] },
      { ignoreUnknownFields: true }
    );

    const participantToken = await createParticipantToken(
      { identity: participantIdentity, name: participantName },
      roomName,
      roomConfig
    );

    return NextResponse.json({
      success: true,
      mode: 'simulated',
      call_id: callId,
      serverUrl: LIVEKIT_URL,
      roomName,
      participantName,
      participantIdentity,
      participantToken,
      phone_number: phoneNumber,
      recipient_name: recipientName,
      scheme_name: schemeName,
      deadline_date: deadlineDate,
      opening_script: `नमस्ते ${recipientName} जी! मैं भारत फाइनेंस से फिनसाथी बोल रही हूँ। आपके ${schemeName} की अंतिम तिथि ${deadlineDate} को समाप्त हो रही है।`,
    });
  } catch (error) {
    if (error instanceof Error) {
      console.error('Outbound API error:', error);
      return new NextResponse(error.message, { status: 500 });
    }
    return new NextResponse('Internal server error', { status: 500 });
  }
}

function createParticipantToken(
  userInfo: AccessTokenOptions,
  roomName: string,
  roomConfig?: RoomConfiguration
): Promise<string> {
  const at = new AccessToken(API_KEY, API_SECRET, {
    ...userInfo,
    ttl: '15m',
  });
  const grant: VideoGrant = {
    room: roomName,
    roomJoin: true,
    canPublish: true,
    canPublishData: true,
    canSubscribe: true,
  };
  at.addGrant(grant);

  if (roomConfig) {
    at.roomConfig = roomConfig;
  }

  return at.toJwt();
}
