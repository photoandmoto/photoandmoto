// YouTube videos shown in ONE card of the homepage gallery band
// (GalleryBand.astro), next to the big gallery tile. The card starts with the
// first video and rotates through the list every 8 s (it pauses like the
// gallery tiles do). Clicking plays the video currently on the card in a
// pop-up. An empty list hides the card; the band then shows one more gallery.
//
// `id` is the 11 characters after youtu.be/ (drop any ?si=... tracking part).
// `thumb` is OUR OWN copy of the thumbnail in public/images/video/<id>.jpg,
// so the page makes no request to Google until someone presses play.
// Keep titles short: the tile fits about two lines.

export interface FeaturedVideo {
  id: string;
  title: { fi: string; en: string };
  thumb: string;
}

export const featuredVideos: FeaturedVideo[] = [
  {
    id: 'rtB0hNo1j0c',
    title: { fi: 'Tough Racing Watch the Finish', en: 'Tough Racing Watch the Finish' },
    thumb: '/images/video/rtB0hNo1j0c.jpg',
  },
  {
    id: 'jSuv-oTiHzw',
    title: { fi: 'Hyvinkää motocross track', en: 'Hyvinkää motocross track' },
    thumb: '/images/video/jSuv-oTiHzw.jpg',
  },
  {
    id: 'QVjr1BfNE18',
    title: { fi: 'SMX Texas 2024', en: 'SMX Texas 2024' },
    thumb: '/images/video/QVjr1BfNE18.jpg',
  },
];
