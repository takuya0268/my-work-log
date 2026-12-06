const paths={
 book:'<path d="M5 4h13a1 1 0 0 1 1 1v15H6a2 2 0 0 1-2-2V6a2 2 0 0 1 1-2Zm-1 13a2 2 0 0 1 2-2h13M8 4v11m4-7h4m-4 3h3"/>',
 edit:'<path d="m14 5 5 5M4 20l5-1L20 8a2 2 0 0 0-4-4L5 15z"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-14 4h2m3 0h2"/>',
 chart:'<path d="M4 4v16h17M8 16v-4m5 4V7m5 9v-6"/>',
 archive:'<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v11h14V9m-10 4h6"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 leaf:'<path d="M20 3c-8 0-15 3-15 10a6 6 0 0 0 6 6c7 0 9-9 9-16ZM4 21l11-12"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
 moon:'<path d="M20.5 14.5A9 9 0 0 1 9 3.4a9 9 0 1 0 11.5 11.1Z"/>',
 bag:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V4h8v3M3 12c6 3 12 3 18 0m-9 0v3"/>',
 cup:'<path d="M4 8h12v5a6 6 0 0 1-12 0Zm12 1h2a3 3 0 0 1 0 6h-2M3 21h16M8 3v2m4-2v2"/>',
 half:'<circle cx="12" cy="12" r="9"/><path d="M12 3v18m0-15 4 3m-4 1 6 4m-6 0 4 3"/>',
 left:'<path d="m14 6-6 6 6 6"/>',right:'<path d="m10 6 6 6-6 6"/>',
 check:'<path d="m4 12 5 5L20 6"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',
 save:'<path d="M4 3h13l4 4v14H3V3Zm3 0v6h9V3M7 20v-7h10v7"/>',
 shield:'<path d="m12 2 8 4v6c0 5-4 8-8 10-4-2-8-5-8-10V6Z"/><path d="m8 12 3 3 5-6"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',
 file:'<path d="M5 2h9l5 5v15H5Zm9 0v6h5M8 13h8m-8 4h6"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
 restore:'<path d="M3 5v6h6M3 11a9 9 0 1 1 2 7m7-11v6l4 2"/>',
 settings:'<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
 trash:'<path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>'
}
export const icon=(name,size=20)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]||''}</svg>`
export const typeIcons={normal:'sun',night:'moon',holiday:'bag',off:'cup',paid:'leaf',half:'half'}

