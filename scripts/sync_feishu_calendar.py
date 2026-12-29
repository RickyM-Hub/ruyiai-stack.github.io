"""Generate a public Feishu schedule candidate for this Beijing month and the next 11.

Designate materials with one plain-text `Public-Link: https://…` line per URL.
"""
import argparse
import configparser
import json
import os
import re
import sys
from datetime import datetime, timedelta, timezone
from http.client import HTTPException
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import quote, urlencode, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

BASELINE = Path(__file__).resolve().parents[1] / 'community/meetings/schedule.json'
CHINA = timezone(timedelta(hours=8))
TOKEN = 'https://accounts.feishu.cn/oauth/v3/token'
CALENDARS = 'https://open.feishu.cn/open-apis/calendar/v4/calendars/'


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None  # Never forward credentials to a redirect target.


urlopen = build_opener(NoRedirect).open


def required(value):
    if not isinstance(value, str) or not value.strip():
        raise ValueError
    return value.strip()


def credentials(path):
    keys = ('app_id', 'app_secret', 'calendar_id')
    if path is None:
        return tuple(required(os.environ['FEISHU_' + key.upper()]) for key in keys)
    config = configparser.ConfigParser(interpolation=None)
    with path.open(encoding='utf-8-sig') as stream:
        config.read_file(stream)
    return tuple(required(config['feishu'][key]) for key in keys)


def request_json(request):
    with urlopen(request, timeout=15) as response:
        body = json.load(response)
        if getattr(response, 'status', 200) != 200 or type(body['code']) is not int or body['code'] != 0:
            raise ValueError
        return body


def pages(url, headers, **params):
    seen = set()
    while True:
        query = urlencode(dict(params, page_size=500))
        data = request_json(Request(url + '?' + query, headers=headers))['data']
        if not isinstance(data['items'], list) or not isinstance(data['has_more'], bool):
            raise ValueError
        yield from data['items']
        if not data['has_more']:
            return
        cursor = required(data['page_token'])
        if cursor in seen:
            raise ValueError
        seen.add(cursor)
        params['page_token'] = cursor


def month_start():
    return datetime.now(CHINA).replace(day=1, hour=0, minute=0, second=0, microsecond=0)


def local_time(value):
    if value.get('date'):
        return datetime.strptime(value['date'], '%Y-%m-%d').replace(tzinfo=CHINA)
    return datetime.fromtimestamp(int(str(value['timestamp'])), CHINA)


def web_url(value):
    value = value.strip()
    if value.startswith('vc.feishu.cn/'):
        value = 'https://' + value
    if not re.fullmatch(r'''https?://[^\s\x00-\x1f\x7f\\<>"']+''', value, re.I):
        return ''
    try:
        parsed = urlsplit(value)
        if parsed.hostname and parsed.username is None and parsed.port != 0:
            return value
    except ValueError:
        pass
    return ''


def project(event, parent, first, after):
    start, end = local_time(event['start_time']), local_time(event['end_time'])
    all_day = bool(event['start_time'].get('date'))
    if end <= start or all_day != bool(event['end_time'].get('date')):
        raise ValueError
    if end <= first or start >= after:
        return None

    # A moved or edited exception must not reuse the original joining details.
    if event.get('is_exception'):
        parent = {}
    name = required(event.get('summary', parent.get('summary')))
    video = event.get('vchat', parent.get('vchat')) or {}
    raw = '' if video.get('vc_type') == 'no_meeting' else (video.get('meeting_url') or '').strip()
    meeting = web_url(raw)
    app = web_url(event.get('app_link', parent.get('app_link')) or '')
    links = []
    for line in (event.get('description', parent.get('description')) or '').splitlines():
        if line.strip().startswith('Public-Link: '):
            url = web_url(line.strip().removeprefix('Public-Link: '))
            if url and url not in (meeting, app) and url not in links:
                links.append(url)
    location = (event.get('location') or {}).get('name') or ''
    row = dict(source='feishu', date=start.date().isoformat(),
               last=(end - timedelta(seconds=1)).date().isoformat(),
               time='' if all_day else f'{start:%H:%M}–{end:%H:%M}', allDay=all_day,
               title=[name, name], location=location.strip(), meetingUrl=meeting,
               meetingNumber=raw if re.fullmatch('[0-9]+', raw) else '', appLink=app, links=links)
    if not all_day:
        row['durationMinutes'] = (end - start) // timedelta(minutes=1)
        if start.date() != end.date():
            row['endDate'] = end.date().isoformat()
    return row


def public(event):
    return event.get('visibility') == 'public' and event.get('status') == 'confirmed'


def collect(url, headers, first):
    after = first.replace(year=first.year + 1)
    parents, candidates, blocked = {}, {}, set()

    def record(event, parent=None):
        key = required(event['event_id'])
        if not public(event):
            blocked.add(key)
            return
        if event.get('recurrence') and not event.get('is_exception') and parent is None:
            if key in parents and parents[key] != event:
                raise ValueError
            parents[key] = event
            return
        candidates.setdefault(key, []).append((event, parent))

    # Read the entire anchored listing before expanding any series. Tombstones and
    # private overrides can appear on a different page from the public event.
    for event in pages(url, headers, anchor_time=int(first.timestamp())):
        record(event)
    for key, parent in parents.items():
        if key in blocked:
            continue
        endpoint = url + '/' + quote(key, safe='') + '/instances'
        month = first
        while month < after:
            following = (month + timedelta(days=32)).replace(day=1)
            for event in pages(endpoint, headers, start_time=int(month.timestamp()) - 1,
                               end_time=int(following.timestamp())):
                record(event, parent)
            month = following

    result = []
    for key, copies in candidates.items():
        if key in blocked:
            continue
        # An exception listed independently needs a verified parent too. Feishu
        # uses <series>_0 for the master and <series>_<occurrence> for instances.
        parent = next((p for _, p in copies if p is not None), None)
        exceptions = [e for e, _ in copies if e.get('is_exception')]
        series, _, suffix = key.rpartition('_')
        occurrence = series and suffix.isdecimal() and suffix != '0'
        if (exceptions or occurrence) and parent is None:
            master = series + '_0'
            if master not in parents or master in blocked:
                continue
            parent = parents[master]
        selected = exceptions or [e for e, _ in copies]
        rows = [project(e, parent or {}, first, after) for e in selected]
        if any(row != rows[0] for row in rows):
            raise ValueError  # Conflicting snapshots: never guess which is current.
        if rows[0] is not None:
            result.append(rows[0])
    return sorted(result, key=lambda r: (r['date'], r['time'], r['title'], json.dumps(r)))


def fetch(app_id, secret, calendar_id):
    form = urlencode(dict(grant_type='client_credentials', client_id=app_id, client_secret=secret))
    token = required(request_json(Request(TOKEN, data=form.encode()))['access_token'])
    headers = {'Authorization': 'Bearer ' + token}
    url = CALENDARS + quote(calendar_id, safe='@')
    calendar = request_json(Request(url, headers=headers))['data']
    if (calendar['calendar_id'] != calendar_id or calendar['type'] != 'shared'
            or calendar.get('is_deleted', False) is not False
            or calendar['role'] not in ('reader', 'writer', 'owner')):
        raise ValueError
    return collect(url + '/events', headers, month_start())


def manual_rows():
    baseline = json.loads(BASELINE.read_text(encoding='utf-8'))
    if isinstance(baseline, list):
        return []  # The old bare array contained only demonstration data.
    if baseline['version'] != 1 or not isinstance(baseline['meetings'], list):
        raise ValueError
    manual = [row for row in baseline['meetings'] if row.get('source') != 'feishu']
    if any(not public(row) or row.get('access', 'Open') != 'Open' for row in manual):
        raise ValueError  # Preserve the original file for review rather than dropping rows.
    return manual


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', required=True, type=Path)
    parser.add_argument('--config', type=Path, help='Use a local [feishu] INI instead of FEISHU_*')
    parser.add_argument('--allow-empty', action='store_true', help='Accept a verified empty public result')
    args = parser.parse_args(argv)
    stage = 'checking inputs'
    try:
        if args.output.resolve() in (BASELINE.resolve(), args.config and args.config.resolve()):
            raise ValueError
        manual = manual_rows()
        settings = credentials(args.config)
        stage = 'reading and validating Feishu data'
        synced = fetch(*settings)
        if not synced and not args.allow_empty:
            print('No public meetings; candidate withheld.', file=sys.stderr)
            return 1
        stage = 'writing candidate'
        content = json.dumps(dict(version=1, meetings=manual + synced), ensure_ascii=False,
                             allow_nan=False, indent=2) + '\n'
        with TemporaryDirectory(dir=args.output.parent) as folder:
            path = Path(folder) / 'candidate.json'
            path.write_text(content, encoding='utf-8')
            path.replace(args.output)
    except (OSError, HTTPException, ValueError, TypeError, KeyError, AttributeError,
            OverflowError, RuntimeError, configparser.Error):
        print(f'Sync failed while {stage}.', file=sys.stderr)
        return 1
    print(f'Candidate: {len(synced)} public meetings, {len(manual)} manual.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
