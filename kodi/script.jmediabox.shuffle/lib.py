# JMediaBox Shuffle: shared helpers. Talks to the same Jellyfin server and user as JellyCon.
import json
import os
import random
import re
import time
import urllib.request

import xbmc
import xbmcaddon
import xbmcvfs

ADDON_ID = 'script.jmediabox.shuffle'
DATA = xbmcvfs.translatePath('special://profile/addon_data/%s/' % ADDON_ID)
HISTORY = os.path.join(DATA, 'history.json')   # {series_id: {"name": str, "seen": [episode ids]}}
QUEUE = os.path.join(DATA, 'queue.json')       # {"series": id, "items": {episode id: 1}}
MAX_QUEUE = 100
SEEN_AT = 0.5    # counts as shuffled once half of it has played
WATCHED_AT = 0.9  # marked watched in Jellyfin once 90% has played


def log(msg):
    xbmc.log('[jmediabox.shuffle] ' + msg, xbmc.LOGINFO)


def load(path, default):
    try:
        with open(path, encoding='utf-8') as f:
            return json.load(f)
    except Exception:
        return default


def save(path, data):
    os.makedirs(DATA, exist_ok=True)
    tmp = path + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(data, f)
    os.replace(tmp, path)


class Jellyfin:
    def __init__(self):
        jc = xbmcaddon.Addon('plugin.video.jellycon')
        self.server = jc.getSetting('server_address').strip().rstrip('/')
        if self.server and not self.server.startswith('http'):
            self.server = 'http://' + self.server
        auth = load(xbmcvfs.translatePath('special://profile/addon_data/plugin.video.jellycon/auth.json'), {})
        user = auth if 'token' in auth or 'AccessToken' in auth else (list(auth.values()) or [{}])[0]
        self.token = user.get('token') or user.get('AccessToken')
        self.user = user.get('user_id') or user.get('UserId')
        if not (self.server and self.token and self.user):
            raise RuntimeError('JellyCon is not signed in')

    def call(self, path, method='GET'):
        req = urllib.request.Request(self.server + path, method=method,
                                     headers={'Authorization': 'MediaBrowser Token="%s"' % self.token, 'Accept': 'application/json'})
        with urllib.request.urlopen(req, timeout=30) as r:
            body = r.read()
        return json.loads(body) if body else None

    def item(self, item_id):
        return self.call('/Users/%s/Items/%s' % (self.user, item_id))

    def episodes(self, parent_id):
        r = self.call('/Users/%s/Items?ParentId=%s&IncludeItemTypes=Episode&Recursive=true&IsMissing=false'
                      '&Fields=Overview,MediaSources&ImageTypeLimit=1&SortBy=SortName' % (self.user, parent_id))
        return [e for e in (r or {}).get('Items', []) if e.get('LocationType') != 'Virtual']

    def mark_watched(self, item_id):
        self.call('/Users/%s/PlayedItems/%s' % (self.user, item_id), method='POST')

    def stream_url(self, ep):
        src = (ep.get('MediaSources') or [{}])[0].get('Id') or ep['Id']
        # Same direct-play URL JellyCon uses; no token in it, so none lands in kodi.log.
        return '%s/Videos/%s/stream?static=True&MediaSourceId=%s' % (self.server, ep['Id'], src)

    def image(self, item_id, kind):
        return '%s/Items/%s/Images/%s' % (self.server, item_id, kind)


VIDEO_ID = re.compile(r'/Videos/([0-9a-f]{32})/stream', re.I)


def notify(heading, text, ms=6000):
    xbmc.executebuiltin('Notification(%s,%s,%d)' % (heading.replace(',', ' '), text.replace(',', ' '), ms))
