"""Offline CLI tests. Run with python3 -B -m unittest discover -s scripts."""
import io
import json
import os
import tempfile
import unittest
from contextlib import redirect_stderr, redirect_stdout
from datetime import datetime
from http.client import IncompleteRead
from pathlib import Path
from unittest.mock import patch
from urllib.parse import parse_qs, urlsplit

import sync_feishu_calendar as sync


def event(key, **fields):
    return dict(dict(event_id=key, summary='例会', visibility='public', status='confirmed',
                     start_time={'date': '2025-01-02'}, end_time={'date': '2025-01-04'}), **fields)


class SyncTest(unittest.TestCase):
    def setUp(self):
        folder = self.enterContext(tempfile.TemporaryDirectory())
        self.output = Path(folder) / 'candidate.json'
        self.base = Path(folder) / 'schedule.json'
        self.base.write_text('[{"title":"legacy"}]')
        self.enterContext(patch.object(sync, 'BASELINE', self.base))
        self.enterContext(patch.object(sync, 'month_start', return_value=datetime(2025, 1, 1, tzinfo=sync.CHINA)))
        self.enterContext(patch.dict(os.environ, FEISHU_APP_ID='client', FEISHU_APP_SECRET='key%secret',
                                     FEISHU_CALENDAR_ID='team@calendar'))
        self.enterContext(patch.object(sync, 'urlopen', self.respond))
        self.calendar = dict(calendar_id='team@calendar', type='shared', role='reader')
        self.rows = [event('raw-id')]
        self.instances = []
        self.windows = set()
        self.failure = None

    def respond(self, request, timeout):
        url = urlsplit(request.full_url)
        params = parse_qs(url.query)
        if url.hostname == 'accounts.feishu.cn':
            self.assertEqual(parse_qs(request.data.decode()), dict(client_id=['client'],
                             client_secret=['key%secret'], grant_type=['client_credentials']))
            return io.BytesIO(b'{"code":0,"access_token":"token-secret"}')
        self.assertEqual(request.get_header('Authorization'), 'Bearer token-secret')
        self.assertEqual(url.hostname, 'open.feishu.cn')
        path = url.path.removeprefix('/open-apis/calendar/v4/calendars/team@calendar')
        if not path:
            data = self.calendar
        else:
            self.assertIn(path, ('/events', '/events/s_0/instances'))
            if path.endswith('/instances'):
                self.windows.add((int(params['start_time'][0]), int(params['end_time'][0])))
                rows = self.instances
            else:
                rows = self.rows
            if 'page_token' not in params:
                data = dict(items=rows[:1], has_more=True, page_token='next')
            elif isinstance(self.failure, Exception):
                raise self.failure
            elif self.failure is not None:
                return io.BytesIO(json.dumps(self.failure).encode())
            else:
                data = dict(items=rows[1:], has_more=False)
        return io.BytesIO(json.dumps(dict(code=0, data=data)).encode())

    def invoke(self, *args, success=True):
        log = io.StringIO()
        with redirect_stdout(log), redirect_stderr(log):
            code = sync.main(['--output', str(self.output), *args])
        self.assertEqual(code == 0, success, log.getvalue())
        self.assertNotRegex(log.getvalue(), 'secret|calendar@|raw-id|例会|Traceback')
        if success:
            return json.loads(self.output.read_text())

    def test_public_projection_and_exclusive_all_day_end(self):
        self.rows[0].update(location={'name': 'Room', 'address': 'secret'},
                            description='https://secret.org\nPublic-Link: https://docs.org/a\n'
                                        'Public-Link: https://docs.org/a\nPublic-Link: javascript:x',
                            vchat={'meeting_url': '123456', 'description': 'Public-Link: https://secret.org'},
                            app_link='https://applink.feishu.cn/a')
        self.assertEqual(self.invoke(), {'version': 1, 'meetings': [dict(
            source='feishu', date='2025-01-02', last='2025-01-03', time='', allDay=True,
            title=['例会', '例会'], location='Room', meetingUrl='', meetingNumber='123456',
            appLink='https://applink.feishu.cn/a', links=['https://docs.org/a'])]})

    def test_overlap_midnight_and_window_edges(self):
        self.rows += [event('early', start_time={'timestamp': '1735659000'},
                            end_time={'timestamp': '1735662600'}),
                      event('past', start_time={'date': '2024-12-30'}, end_time={'date': '2025-01-01'}),
                      event('future', start_time={'date': '2026-01-01'}, end_time={'date': '2026-01-02'})]
        first, second = self.invoke()['meetings']
        self.assertEqual(first['durationMinutes'], 60)
        self.assertEqual((first['date'], first['last'], first['time'], first['endDate']),
                         ('2024-12-31', '2025-01-01', '23:30–00:30', '2025-01-01'))
        self.rows.reverse()
        self.assertEqual(self.invoke()['meetings'], [first, second])

    def test_series_requires_both_permissions_and_honors_overrides(self):
        self.rows = [event('s_0', recurrence='FREQ=WEEKLY', vchat={'meeting_url': 'vc.feishu.cn/j/1'}),
                     event('s_1', is_exception=True, visibility='private'),
                     dict(event_id='s_2', status='cancelled'),
                     event('s_3', is_exception=True, summary='Moved', app_link='https://user@host.org'),
                     event('other_0', recurrence='FREQ=DAILY', visibility='private'),
                     event('other_1', is_exception=True), event('x', visibility='default')]
        self.instances = [event('s_1'), event('s_2'), event('s_3'), event('s_4'),
                          event('s_5', visibility=None), event('s_6', status=None)]
        result = self.invoke()['meetings']
        self.assertEqual([(r['title'][0], r['meetingUrl'], r['appLink']) for r in result],
                         [('Moved', '', ''), ('例会', 'https://vc.feishu.cn/j/1', '')])
        self.assertEqual(len(self.windows), 12)
        self.assertEqual((min(self.windows)[0], max(self.windows)[1]), (1735660799, 1767196800))
        self.rows[0]['visibility'] = 'default'
        self.assertEqual(self.invoke('--allow-empty')['meetings'], [])

    def test_manual_preservation_and_verified_empty(self):
        manual = {'title': ['Manual', 'Manual'], 'visibility': 'public', 'status': 'confirmed', 'extra': True}
        self.base.write_text(json.dumps(dict(version=1, meetings=[manual, {'source': 'feishu'}])))
        self.rows = []
        self.invoke(success=False)
        self.assertFalse(self.output.exists())
        self.assertEqual(self.invoke('--allow-empty')['meetings'], [manual])

    def test_restricted_manual_rows_block_publication_without_deletion(self):
        for row in [{}, event('x', access='Invited'), event('x', visibility='private'),
                    event('x', status='cancelled')]:
            original = json.dumps(dict(version=1, meetings=[row]))
            self.base.write_text(original)
            self.invoke(success=False)
            self.assertEqual(self.base.read_text(), original)
            self.assertFalse(self.output.exists())

    def test_unflagged_occurrence_cannot_bypass_private_parent(self):
        self.rows += [event('series_0', recurrence='FREQ=DAILY', visibility='private'),
                      event('series_1735660800', summary='secret')]
        self.assertEqual(len(self.invoke()['meetings']), 1)

    def test_local_ini_and_candidate_boundary(self):
        config = self.output.with_suffix('.ini')
        config.write_text('[feishu]\napp_id=client\napp_secret=key%secret\ncalendar_id=team@calendar\n')
        with patch.dict(os.environ, {}, clear=True):
            self.invoke(success=False)
            self.invoke('--config', str(config))
        self.output = self.base
        self.invoke(success=False)
        self.assertIn('legacy', self.base.read_text())

    def test_bad_calendar_and_invalid_duration(self):
        for change in [dict(type='primary'), dict(role='free_busy_reader'), dict(is_deleted=True),
                       dict(calendar_id='other')]:
            with patch.dict(self.calendar, change):
                self.invoke('--allow-empty', success=False)
        self.rows[0]['end_time'] = self.rows[0]['start_time']
        self.invoke('--allow-empty', success=False)

    def test_incomplete_reads_never_replace_candidate(self):
        self.output.write_text('previous')
        for self.failure in [TimeoutError('secret'), IncompleteRead(b'secret'), dict(code=191002, msg='secret'),
                             dict(code=0, data=dict(items=[])), dict(code=0, data=dict(has_more=False)),
                             dict(code=0, data=dict(items=[], has_more=True, page_token='next'))]:
            self.invoke('--allow-empty', success=False)
            self.assertEqual(self.output.read_text(), 'previous')


if __name__ == '__main__':
    unittest.main()
