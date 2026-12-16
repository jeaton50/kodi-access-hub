# JMediaBox Shuffle. Run as: RunScript(script.jmediabox.shuffle,shuffle,<season or series id>)
#                             RunScript(script.jmediabox.shuffle,reset,<season or series id>)
import random
import sys

import xbmc
import xbmcgui

import lib


def series_of(jf, item_id):
    it = jf.item(item_id)
    if it.get('Type') == 'Series':
        return it['Id'], it.get('Name', ''), it
    return it.get('SeriesId') or item_id, it.get('SeriesName', ''), it


def shuffle(item_id):
    jf = lib.Jellyfin()
    series, show, parent = series_of(jf, item_id)
    what = show + ('' if parent.get('Type') == 'Series' else ', ' + parent.get('Name', ''))
    episodes = jf.episodes(item_id)
    if not episodes:
        return lib.notify(what or 'Shuffle', 'No episodes found')
    history = lib.load(lib.HISTORY, {})
    entry = history.setdefault(series, {'name': show, 'seen': []})
    seen = set(entry['seen'])
    pool = [e for e in episodes if e['Id'] not in seen]
    note = '%d of %d not shuffled yet' % (len(pool), len(episodes))
    if not pool:
        # Everything here has played: start this season (or the show) over.
        ids = {e['Id'] for e in episodes}
        entry['seen'] = [i for i in entry['seen'] if i not in ids]
        pool = episodes
        note = 'Seen them all. Starting over with all %d' % len(episodes)
    lib.save(lib.HISTORY, history)
    random.shuffle(pool)
    pool = pool[:lib.MAX_QUEUE]

    playlist = xbmc.PlayList(xbmc.PLAYLIST_VIDEO)
    playlist.clear()
    queue = {'series': series, 'items': {}}
    for ep in pool:
        url = jf.stream_url(ep)
        li = xbmcgui.ListItem(label=ep.get('Name', ''), path=url)
        tag = li.getVideoInfoTag()
        tag.setMediaType('episode')
        tag.setTitle(ep.get('Name', ''))
        tag.setTvShowTitle(ep.get('SeriesName', show))
        tag.setSeason(int(ep.get('ParentIndexNumber') or 0))
        tag.setEpisode(int(ep.get('IndexNumber') or 0))
        tag.setPlot(ep.get('Overview', '') or '')
        if ep.get('RunTimeTicks'):
            tag.setDuration(int(ep['RunTimeTicks'] / 10000000))
        li.setArt({'thumb': jf.image(ep['Id'], 'Primary'), 'fanart': jf.image(series, 'Backdrop'),
                   'poster': jf.image(series, 'Primary'), 'tvshow.poster': jf.image(series, 'Primary')})
        playlist.add(url, li)
        queue['items'][ep['Id']] = 1
    lib.save(lib.QUEUE, queue)
    lib.log('shuffle %s (%s): %s, queued %d' % (item_id, what, note, len(pool)))
    xbmc.Player().play(playlist)
    lib.notify('Shuffle: ' + what, note)


def reset(item_id):
    jf = lib.Jellyfin()
    series, show, _ = series_of(jf, item_id)
    history = lib.load(lib.HISTORY, {})
    history.pop(series, None)
    lib.save(lib.HISTORY, history)
    lib.log('reset %s (%s)' % (series, show))
    lib.notify('Shuffle: ' + (show or 'show'), 'Reset. Every episode is back in the shuffle')


if __name__ == '__main__':
    args = sys.argv[1:]
    try:
        if len(args) >= 2 and args[0] == 'shuffle':
            shuffle(args[1])
        elif len(args) >= 2 and args[0] == 'reset':
            reset(args[1])
        else:
            lib.notify('JMediaBox Shuffle', 'Start it from the Enhanced menu')
    except Exception as e:
        lib.log('error: %r' % e)
        lib.notify('Shuffle', 'Could not shuffle: %s' % e)
