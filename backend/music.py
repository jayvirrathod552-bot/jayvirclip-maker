import os
import sys
import json
import traceback

def get_ytmusic_client():
    try:
        from ytmusicapi import YTMusic
        
        # Check for oauth.json in various locations
        possible_oauth = [
            os.path.join(os.path.dirname(__file__), "oauth.json"),
            os.path.join(os.path.dirname(__file__), "..", "oauth.json"),
            "oauth.json"
        ]
        
        for oauth_path in possible_oauth:
            if os.path.exists(oauth_path):
                try:
                    return YTMusic(oauth_path)
                except Exception:
                    pass
        
        # Default unauthenticated public search (works for searching songs & albums)
        return YTMusic()
    except Exception as e:
        print(json.dumps({"error": f"Failed to initialize ytmusicapi: {e}"}))
        return None

def search_songs(query: str, limit: int = 12):
    yt = get_ytmusic_client()
    if not yt:
        return []
    
    try:
        results = yt.search(query, filter="songs")
        songs = []
        for r in results[:limit]:
            video_id = r.get("videoId")
            if not video_id:
                continue
            
            artists = ", ".join([a.get("name", "") for a in r.get("artists", []) if a.get("name")])
            title = r.get("title", "Unknown Track")
            duration = r.get("duration", "")
            
            thumbnails = r.get("thumbnails", [])
            thumb = thumbnails[-1].get("url") if thumbnails else f"https://i.ytimg.com/vi/{video_id}/hqdefault.jpg"
            
            songs.append({
                "videoId": video_id,
                "title": title,
                "artist": artists or "Artist",
                "duration": duration,
                "thumbnailUrl": thumb,
                "youtubeUrl": f"https://www.youtube.com/watch?v={video_id}"
            })
        return songs
    except Exception as e:
        print(f"[music.py] Search error: {e}", file=sys.stderr)
        return []

def get_curated_trending_bgm():
    """Curated viral background music presets that work perfectly under video narration."""
    return [
        {
            "videoId": "9A2V_M1b_bE",
            "title": "Aesthetic Chill Lofi Beat",
            "artist": "Lofi Vibes",
            "duration": "2:30",
            "tag": "☕ Lo-Fi Chill",
            "thumbnailUrl": "https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=200&auto=format&fit=crop&q=60"
        },
        {
            "videoId": "G8eGgYQ4334",
            "title": "Dramatic Suspense Cinematic Hit",
            "artist": "Epic Sound",
            "duration": "2:15",
            "tag": "🎬 Dramatic / Suspense",
            "thumbnailUrl": "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=200&auto=format&fit=crop&q=60"
        },
        {
            "videoId": "k4q_mR_n6Xk",
            "title": "Phonk Viral Motivation Beat",
            "artist": "Drift Wave",
            "duration": "2:05",
            "tag": "⚡ High Adrenaline Phonk",
            "thumbnailUrl": "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=200&auto=format&fit=crop&q=60"
        },
        {
            "videoId": "1X5J6t9kM8g",
            "title": "Upbeat Tech & Vlog Background",
            "artist": "Sunny Studio",
            "duration": "2:45",
            "tag": "🔥 Upbeat Vlog / Tech",
            "thumbnailUrl": "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=200&auto=format&fit=crop&q=60"
        },
        {
            "videoId": "7w_T6F9aHq4",
            "title": "Emotional Piano Storyteller",
            "artist": "Piano Melodies",
            "duration": "3:00",
            "tag": "💔 Emotional / Story",
            "thumbnailUrl": "https://images.unsplash.com/photo-1520523839898-507127053075?w=200&auto=format&fit=crop&q=60"
        }
    ]

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(json.dumps({"error": "Usage: python music.py <search|trending> [query]"}))
        sys.exit(1)
    
    cmd = sys.argv[1].lower()
    if cmd == "search":
        q = sys.argv[2] if len(sys.argv) > 2 else "lofi beats"
        songs = search_songs(q)
        print(json.dumps({"success": True, "songs": songs}))
    elif cmd == "trending":
        presets = get_curated_trending_bgm()
        print(json.dumps({"success": True, "songs": presets}))
    else:
        print(json.dumps({"error": f"Unknown command: {cmd}"}))
