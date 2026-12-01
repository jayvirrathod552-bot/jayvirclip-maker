import sys
import json
import yt_dlp

LANGUAGE_MAP = {
    'hi': {'name': 'Hindi (हिन्दी Dub)', 'flag': '🇮🇳', 'priority': 1},
    'en': {'name': 'English (Original)', 'flag': '🇺🇸', 'priority': 2},
    'es': {'name': 'Spanish (Español)', 'flag': '🇪🇸', 'priority': 3},
    'fr': {'name': 'French (Français)', 'flag': '🇫🇷', 'priority': 4},
    'de': {'name': 'German (Deutsch)', 'flag': '🇩🇪', 'priority': 5},
    'ja': {'name': 'Japanese (日本語)', 'flag': '🇯🇵', 'priority': 6},
    'pt': {'name': 'Portuguese (Português)', 'flag': '🇧🇷', 'priority': 7},
    'ru': {'name': 'Russian (Русский)', 'flag': '🇷🇺', 'priority': 8},
    'ar': {'name': 'Arabic (العربية)', 'flag': '🇸🇦', 'priority': 9},
    'ta': {'name': 'Tamil (தமிழ்)', 'flag': '🇮🇳', 'priority': 10},
    'te': {'name': 'Telugu (తెలుగు)', 'flag': '🇮🇳', 'priority': 11},
    'bn': {'name': 'Bengali (বাংলা)', 'flag': '🇮🇳', 'priority': 12},
    'mr': {'name': 'Marathi (मराठी)', 'flag': '🇮🇳', 'priority': 13},
    'pa': {'name': 'Punjabi (ਪੰਜਾਬੀ)', 'flag': '🇮🇳', 'priority': 14},
    'ml': {'name': 'Malayalam (മലയാളം)', 'flag': '🇮🇳', 'priority': 15},
    'ko': {'name': 'Korean (한국어)', 'flag': '🇰🇷', 'priority': 16},
    'id': {'name': 'Indonesian (Bahasa)', 'flag': '🇮🇩', 'priority': 17},
    'it': {'name': 'Italian (Italiano)', 'flag': '🇮🇹', 'priority': 18},
    'tr': {'name': 'Turkish (Türkçe)', 'flag': '🇹🇷', 'priority': 19},
    'vi': {'name': 'Vietnamese (Tiếng Việt)', 'flag': '🇻🇳', 'priority': 20},
    'th': {'name': 'Thai (ไทย)', 'flag': '🇹🇭', 'priority': 21},
    'zh': {'name': 'Chinese (中文)', 'flag': '🇨🇳', 'priority': 22},
}

def get_audio_tracks(video_url: str):
    opts = {
        'quiet': True,
        'skip_download': True,
        'extract_flat': False,
        'no_warnings': True,
        'socket_timeout': 12,
    }
    try:
        with yt_dlp.YoutubeDL(opts) as ydl:
            info = ydl.extract_info(video_url, download=False)
    except Exception as e:
        return {'success': False, 'error': str(e), 'tracks': []}

    formats = info.get('formats', [])
    detected = {}

    for f in formats:
        if f.get('vcodec') == 'none' and f.get('acodec') != 'none':
            lang = f.get('language')
            if lang:
                base = lang.split('-')[0].lower()
                if base not in detected:
                    meta = LANGUAGE_MAP.get(base, {
                        'name': f.get('language_name') or f.get('format_note') or base.upper(),
                        'flag': '🌐',
                        'priority': 99
                    })
                    detected[base] = {
                        'code': base,
                        'rawCode': lang,
                        'name': meta['name'],
                        'flag': meta['flag'],
                        'priority': meta['priority'],
                    }

    tracks = list(detected.values())
    tracks.sort(key=lambda t: t['priority'])

    has_multi = len(tracks) > 1

    return {
        'success': True,
        'videoTitle': info.get('title', ''),
        'duration': info.get('duration', 0),
        'thumbnail': info.get('thumbnail', ''),
        'hasMultiAudio': has_multi,
        'totalTracks': len(tracks),
        'tracks': tracks,
        'heatmap': info.get('heatmap') or [],
        'chapters': info.get('chapters') or [],
    }

if __name__ == '__main__':
    if len(sys.argv) < 2:
        print(json.dumps({'error': 'Usage: python get_audio_tracks.py <url>'}))
        sys.exit(1)

    url = sys.argv[1]
    res = get_audio_tracks(url)
    print(json.dumps(res))
