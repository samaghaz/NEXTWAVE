export const getEmbedUrl = (url: string) => {
    if (!url) return '';
    const trimmed = url.trim();

    try {
        // Handle Vimeo
        const vimeoMatch = trimmed.match(/(?:vimeo\.com\/|player\.vimeo\.com\/video\/)([0-9]+)/i);
        if (vimeoMatch && vimeoMatch[1]) {
            return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
        }

        // Handle YouTube
        let videoId = '';
        let playlistId = '';

        if (trimmed.includes('youtu.be/')) {
            videoId = trimmed.split('youtu.be/')[1]?.split(/[?#&]/)[0];
        } else if (trimmed.includes('v=')) {
            videoId = trimmed.split('v=')[1]?.split(/[?#&]/)[0];
        } else if (trimmed.includes('/shorts/')) {
            videoId = trimmed.split('/shorts/')[1]?.split(/[?#&]/)[0];
        } else if (trimmed.includes('/live/')) {
            videoId = trimmed.split('/live/')[1]?.split(/[?#&]/)[0];
        } else if (trimmed.includes('/embed/')) {
            videoId = trimmed.split('/embed/')[1]?.split(/[?#&]/)[0];
            if (trimmed.includes('list=')) {
                playlistId = trimmed.split('list=')[1]?.split(/[?#&]/)[0];
            }
        } else if (trimmed.includes('list=')) {
            playlistId = trimmed.split('list=')[1]?.split(/[?#&]/)[0];
        }

        if (videoId) {
            let res = `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`;
            if (playlistId) res += `&list=${playlistId}`;
            return res;
        } else if (playlistId) {
            return `https://www.youtube-nocookie.com/embed/videoseries?list=${playlistId}`;
        }

        // Final fallback
        if (trimmed.includes('youtube.com') || trimmed.includes('youtu.be')) {
            const idMatch = trimmed.match(/[?&]v=([^&#]+)/) || trimmed.match(/\/embed\/([^&#?]+)/) || trimmed.match(/\/shorts\/([^&#?]+)/);
            if (idMatch && idMatch[1]) {
                return `https://www.youtube-nocookie.com/embed/${idMatch[1]}?rel=0`;
            }
        }
    } catch (e) {
        console.error('getEmbedUrl error:', e);
    }

    return trimmed;
};
