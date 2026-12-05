// Single source of truth for podcast episodes. Used by /fi/podcast (full list
// with players) and the FI homepage (newest 4 as cards with in-page playback).
//
// Add new episodes at the END: the position is the episode number (index + 1)
// and the /fi/podcast#ep-<index> anchor, so existing links never shift.
//
// `short` is the one-liner under the homepage card title; `image` is the
// homepage card picture (optional — without it the card shows a dark tile
// with a microphone icon).

export interface PodcastEpisode {
  title: string;
  description: string;
  short: string;
  file: string;
  image?: string;
}

export const podcastEpisodes: PodcastEpisode[] = [
  {
    title: 'Heikki Mikkola: Nelinkertainen Motocrossin Maailmanmestari',
    description: 'Tarina legendaarisesta suomalaiskuljettajasta, joka voitti neljä motocrossin maailmanmestaruutta.',
    short: 'Tarina legendaarisesta suomalaiskuljettajasta',
    file: '/audio/Heikki Mikkola_ Nelinkertainen Motocrossin Maailmanmestari.mp3',
    image: '/galleries/hyvinkaa-scramble/display/Heikki Mikkola ja Jaroslav Falta_display.jpg',
  },
  {
    title: 'Honda CR250: Legendan Synty ja Loppu',
    description: 'Honda CR250:n tarina – motocrossin ikonisimman pyörän nousu ja tuotannon päättyminen.',
    short: 'Motocrossin ikonisimman pyörän tarina',
    file: '/audio/Honda CR250_ Legendan Synty ja Loppu.mp3',
    image: '/galleries/suomi-70s/display/Arto Vilkman ja Honda CR 250 1979_display.jpg',
  },
  {
    title: 'Suzuki Motocross Racing: From Disastrous Start to Golden Era',
    description: 'Suzukin tie motocrossin katastrofaalisesta alusta kultaiselle aikakaudelle.',
    short: 'Suzukin tie motocrossin kultaiselle aikakaudelle',
    file: '/audio/Suzuki Motocross Racing_ From Disastrous Start to Golden Era.mp3',
    image: '/galleries/international-70s/display/Hyvinkää GP-250 1971 Joel Robertin, Sylvain Geboersin ja Olle Petterssonin Suzukit_display.jpg',
  },
  {
    title: 'Motocross of Nations: Historia ja Voittajat',
    description: 'Motocross of Nations -kilpailun historia ja sen merkittävimmät voittajat vuosien varrelta.',
    short: 'Motocross of Nations -kilpailun legendat',
    file: '/audio/Motocross of Nations_ Historia ja Voittajat.mp3',
    image: '/galleries/international-70s/display/R. De Coster, H.Everts ja A. Malherbe. Motocross Des Nations 500 Ruskeasanta 1979_display.jpg',
  },
  {
    title: 'Danny "Magoo" Chandlerin perintö motocrossissa',
    description: 'Muisto Danny Chandlerista – lahjakkuudesta, joka jätti lähtemättömän jäljen motocrossiin.',
    short: 'Lahjakkuus, joka jätti lähtemättömän jäljen',
    file: '/audio/Danny _Magoo_ Chandlerin perintö motocrossissa.mp3',
    image: '/images/podcast-magoo.jpg',
  },
];
