# JMediaBox Shuffle service: remembers which shuffled episodes played, and marks them watched in Jellyfin.
# JellyCon only tracks the first episode of its own queues, so this does it for ours.
import xbmc

import lib


class Watcher(xbmc.Player):
    def __init__(self):
        super().__init__()
        self.current = None   # episode id playing from our queue
        self.series = None
        self.seen = False
        self.watched = False

    def onAVStarted(self):
        self.current = None
        try:
            m = lib.VIDEO_ID.search(self.getPlayingFile())
        except Exception:
            return
        queue = lib.load(lib.QUEUE, {})
        if m and m.group(1) in queue.get('items', {}):
            self.current, self.series = m.group(1), queue.get('series')
            self.seen = self.watched = False

    def onPlayBackStopped(self):
        self.current = None

    def onPlayBackEnded(self):
        self.current = None

    def tick(self):
        if not self.current or not self.isPlayingVideo():
            return
        try:
            total = self.getTotalTime()
            done = self.getTime() / total if total > 0 else 0
        except Exception:
            return
        if not self.seen and done >= lib.SEEN_AT:
            self.seen = True
            history = lib.load(lib.HISTORY, {})
            entry = history.setdefault(self.series, {'name': '', 'seen': []})
            if self.current not in entry['seen']:
                entry['seen'].append(self.current)
                lib.save(lib.HISTORY, history)
        if not self.watched and done >= lib.WATCHED_AT:
            self.watched = True
            try:
                lib.Jellyfin().mark_watched(self.current)
                lib.log('marked watched %s' % self.current)
            except Exception as e:
                lib.log('could not mark watched: %r' % e)


if __name__ == '__main__':
    monitor = xbmc.Monitor()
    watcher = Watcher()
    lib.log('service started')
    while not monitor.waitForAbort(10):
        watcher.tick()
