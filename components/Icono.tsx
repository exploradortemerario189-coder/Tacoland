import { dibujarMarco } from '@/lib/marcos';
import { urlFondo, urlMarco } from './Tarjeta';
// Dibujitos propios en pixel art. a, A y l son el color del artículo, su sombra y su brillo; lo demás son colores fijos.
const FIJO: Record<string, string> = { c: '#8a5a2e', C: '#5f3a1b', g: '#c9ced6', G: '#8b929d', o: '#f2c63c', O: '#c8862c', w: '#fff6e0', n: '#2b1a18', v: '#4f9a4b', V: '#2f6b35' };
const D = {
  bloque: '....ll....../..lllllll.../llllllllllll/alllllllllAA/aaalllllAAAA/aaaaalAAAAAA/aaaaaAAAAAAA/aaaaaAAAAAAA/aaaaaAAAAAAA/.aaaaAAAAAA./...aaAAAA.../.....AA.....',
  losa: '............/............/............/....ll....../..lllllll.../llllllllllll/alllllllllAA/aaalllllAAAA/aaaaalAAAAAA/.aaaaAAAAAA./...aaAAAA.../.....AA.....',
  escalones: '............/lllllll...../aaaaaaA...../aaaaaaA...../aaaaaaA...../aaaaaallllll/aaaaaaaaaaaA/aaaaaaaaaaaA/aaaaaaaaaaaA/aaaaaaaaaaaA/AAAAAAAAAAAA/............',
  puerta: '..llllllll../..aAAaaAAa../..aAAaaAAa../..aaaaaaaa../..aAAaaAAa../..aAAaaAAa../..aaaaaaoa../..aAAaaAAa../..aAAaaAAa../..aAAaaAAa../..aaaaaaaa../..AAAAAAAA..',
  trampilla: '............/llllllllllll/aAAAaAAAaAAa/aA.AaA.AaA.a/aAAAaAAAaAAa/aaaaaaaaaaaa/aAAAaAAAaAAa/aA.AaA.AaA.a/aAAAaAAAaAAa/aaaaaaaaaaaa/AAAAAAAAAAAA/............',
  cerca: '.ll......ll./.aA......aA./.aA......aA./laAllllllaAl/aaAaaaaaaaAa/.aA......aA./.aA......aA./laAllllllaAl/aaAaaaaaaaAa/.aA......aA./.aA......aA./.aA......aA.',
  muro: '....llll..../....aaAA..../....aaAA..../llllaaAAllll/aaaaaaAAaaaa/aAaaaaAAaaAa/aaaaaaAAaaaa/aaAaaaAAaAaa/aaaaaaAAaaaa/aAaaaaAAaaAa/AAAAAAAAAAAA/............',
  cartel: '............/llllllllllll/aaaaaaaaaaaa/aAAaAAAaAAAa/aaaaaaaaaaaa/aAAAaAAaAAaa/aaaaaaaaaaaa/AAAAAAAAAAAA/.....cC...../.....cC...../.....cC...../............',
  alfombra: '............/............/............/..llllllll../.llAAAAAAll./.laAllllAal./llaAllllAall/lllaaaaaalll/aaaaaaaaaaaa/AAAAAAAAAAAA/............/............',
  vidrio: 'AAAAAAAAAAAA/AllaaaaaaaaA/AlaaaaaaalaA/AaaaaaaalaaA/AaaaaaalaaaA/AaaaaalaaaaA/AaaaalaaaaaA/AaaalaaaaaaA/AaalaaaaaaaA/AalaaaaaaalA/AaaaaaaaallA/AAAAAAAAAAAA',
  vela: '......o...../.....owo..../.....ooO..../......n...../....lllll.../....aaaaA.../....aaaaA.../....aaaaA.../....aaaaA.../....aaaaA.../...AAAAAAA../............',
  antorcha: '............/.....oo...../....owwo..../....owwO..../....OaaO..../.....aA...../.....cC...../.....cC...../.....cC...../.....cC...../.....cC...../............',
  farol: '.....GG...../....G..G..../.....GG...../...nnnnnn.../..nnnnnnnn../..nlwwwwln../..nlwoowln../..nawoowan../..naaaaaan../..nnnnnnnn../...nnnnnn.../............',
  flor: '....ll....../...laal.ll../..laooallal./..laooaaoal./...laalaaAA./....ll..AA../.....v.v..../.....vv...../..vv.v.vv.../...vvvvv..../.....v....../.....v......',
  planta: '......l...../..l..la..l../..la.la.la../...lala.aA../.l.laaaaA.l./.la.aaaA.la./..laaaaAaaA./...aaaAaaA../....aAaA..../.....AA...../.....AA...../............',
  hojas: '...ll.ll..../.lllaallll../llaallaaalA./laallaaAlaaA/laaaaAlaaaAA/alaAaaaaAaaA/aaaaalaAaaAA/laAaaaaaalAA/aaaalaAaaaA./.AaaaaaaAA../..AAAaAAA.../....AAA.....',
  brote: '....llll..../..llaaaall../.laallaaaaA./.aaaaaalaAA./.aalaaaaaAA./..AaaaaAA.../....AcCA..../.....cC...../.....cC...../....ccCC..../...cCCCCC.../............',
  cofre: '............/.llllllllll./laaaaaaaaaaA/aaaaaaaaaaaA/aaaaaaaaaaaA/AAAAAooAAAAA/aaaaaoOaaaaA/aaaaaOOaaaaA/aaaaaaaaaaaA/aAaaaaaaaaAA/aaaaaaaaaaaA/AAAAAAAAAAAA',
  estandarte: '.cccccccccc./..llllllll../..aaaaaaaA../..aaaaaaaA../..aalaalaA../..aaalaaaA../..aalaalaA../..aaaaaaaA../..aaaaaaaA../..aaaAAaaA../..aAA..AAA../..A......A..',
  espada: '.........ll./........lal./.......lal../......lal.../.....lal..../.c..lal...../.CclaA....../..CcA......./..cCCc....../.cC..C....../cC........../CC..........',
  lanza: '.........lll/........llaa/.......llaaA/........aaA./.......cCA../......cC..../.....cC...../....cC....../...cC......./..cC......../.cC........./cC..........',
  pico: '...lllll..../..laaaaaal../......cCaal./.....cC.Aaa./....cC...Aaa/...cC....Aaa/..cC......Aa/.cC.......A./cC........../C.........../............/............',
  hacha: '......ll..../.....laal.../....laaaacC./....aaaacC../.....aacCaa./......cCaaA./.....cC.AA../....cC....../...cC......./..cC......../.cC........./cC..........',
  pala: '........lll./.......laaal/.......aaaaA/.......aaaA./......cCAA../.....cC...../....cC....../...cC......./..cC......../.cC........./cC........../............',
  azada: '....llllll../....aaaaaal./.......cCaA./......cC..A./.....cC...../....cC....../...cC......./..cC......../.cC........./cC........../............/............',
  arco: '....lll...../..lla..w..../.la....w..../.la.....w.../la......w.../aA......w.../aA......w.../aA......w.../.aA.....w.../.aA....w..../..aAA..w..../....AAA.....',
  pechera: 'll........ll/lal......laA/laaa....aaaA/laaaaaaaaaaA/.AaaaaaaaaA./..laaaaaaA../..laaaaaaA../..laaaaaaA../..aaaaaaaA../..aaaaaaaA../...AAAAAA.../............',
  pantalones: '.llllllllll./.aaaaaaaaaA./.aaaaaaaaaA./.aaaaAAaaaA./.laaA..laaA./.laaA..laaA./.laaA..laaA./.laaA..laaA./.laaA..laaA./.laaA..laaA./.AAAA..AAAA./............',
  lingote: '............/............/.....lllll../...lllllllA./.lllllllaaA./laaaaaaaAAA./laaaaaaaAA../laaaaaaaA.../aaaaaaaaA.../AAAAAAAAA.../............/............',
  gema: '............/...llllll.../..lwwaaaal../.lwaaaaaaaA./laaaaaaaaaAA/AAAAAAAAAAAA/.laaaaaaaAA./..laaaaaAA../...laaaAA.../....laAA..../.....AA...../............',
  polvo: '............/............/......l...../..l......l../.....la...../...llaaA..../..laaaaaA..l/.laaalaaaA../laaaaaaaaaA./aaAaaaaAaaaA/AAAAAAAAAAAA/............',
  disco: '...nnnnnn.../..nnnnnnnn../.nnnGnnnnnn./nnnGnllnnnnn/nnGnlaaAnnnn/nnnnaawAnnnn/nnnnaAAAnnnn/nnnnnAAnnGnn/nnnnnnnnGnnn/.nnnnnnGnnn./..nnnnnnnn../...nnnnnn...',
  bote: '............/............/..........cc/ll.......cll/laAAAAAAcAAa/laaaaaaaaaaA/.aaaaaaaaaA./.AaaaaaaaaA./..AAAAAAAA../............/............/............',
  riel: '.G........G./cGcccccccCGc/.G........G./.G..aaaa..G./cGcccccccCGc/.G..aaaa..G./.G........G./cGcccccccCGc/.G..aaaa..G./.G........G./cGcccccccCGc/.G........G.',
  vagoneta: '............/............/l..........l/la........aA/laaaaaaaaaaA/laaaaaaaaaaA/laaaaaaaaaaA/laaaaaaaaaaA/.AAAAAAAAAA./.nGn....nGn./..n......n../............',
  boton: '............/............/............/............/............/...llllll.../..laaaaaaA../..laaaaaaA../..AAAAAAAA../............/............/............',
  cuadro: 'cccccccccccc/cllllllllllC/cllllllwwllC/cllllllwwllC/clllllllllaC/clAllllllaaC/cAAAlllaaaaC/cAAAAlaaaaaC/cAAAAAaaaaaC/cAAAAAAaaaaC/cccccccccccC/CCCCCCCCCCCC',
  silla: '..ll......../..laA......./..laA......./..laA......./..laA......./..laallllll./..aaaaaaaaA./..AAAAAAAAA./..cC.....cC./..cC.....cC./..cC.....cC./............',
  sofa: '............/..llllllll../.laaaaaaaaA./.laaaaAaaaA./llaaaaAaaall/laAaaaAaaAlA/laAllllllAaA/laaaaaaaaaaA/laaaaaaaaaaA/AAAAAAAAAAAA/.cC......cC./............',
  lampara: '...llllll.../...laaaaA.../..laaaaaaA../..laaaaaaA../.laaaaaaaaA./.owwwwwwwwo./.....cC...../.....cC...../.....cC...../.....cC...../...ccccCC.../............',
  mesa: '............/............/............/llllllllllll/aaaaaaaaaaaA/AAAAAAAAAAAA/.cC......cC./.cC......cC./.cC......cC./.cC......cC./.cC......cC./............',
  huella: '............/...ll..ll.../..laa..laa../..aaa..aaa../l..aA..aA.l./aa........aa/aA..llll..aA/...laaaal.../..laaaaaaA../..aaaaaaaA../..aAA..AAA../............',
  cabeza: '............/.llllllllll./.laaaaaaaaA./.laaaaaaaaA./.laaaaaaaaA./.annaaaannA./.annaaaannA./.aaaaAAaaaA./.aanaaaanaA./.aannnnnnaA./.AAAAAAAAAA./............',
  jarron: '....llll..../....aAAA..../.....aA...../....laaA..../...laaaaA.../..laaaaaaA../..lAaAaAaA../..laAaAaAA../..laaaaaaA../...aaaaAA.../....AAAA..../............',
  libro: '............/.llllllllA../.laaaaaaaAw./.laoooooaAw./.laaaaaaaAw./.laaoooaaAw./.laaaaaaaAw./.laaaaaaaAw./.laaaaaaaAw./.lwwwwwwwww./.AAAAAAAAA../............',
  saco: '....c..c..../.....cc...../....laaA..../...cccccc.../...laaaaA.../..laaaaaaA../.laalaaaaaA./.laaaaaaaaA./.laaaaaaaaA./.aaaaaaaaAA./..AAAAAAAA../............',
  aparato: 'llllllllllll/aGGGGGGGGGGA/aGnnnnnnnnGA/aGnaaaaaanGA/aGnaooooanGA/aGnaowwoanGA/aGnaowwoanGA/aGnaooooanGA/aGnaaaaaanGA/aGnnnnnnnnGA/aGGGGGGGGGGA/AAAAAAAAAAAA',
};
const REGLAS: [RegExp, keyof typeof D][] = [[/_spawn_egg$/, 'huella'], [/spyglass/, 'lanza'], [/on_a_stick/, 'arco'], [/compass|^clock/, 'disco'], [/sofa|couch|armchair/, 'sofa'], [/chair|stool|bench/, 'silla'], [/_lamp$|lamp_|chandelier/, 'lampara'], [/_slab|_carpet$|_rug/, 'losa'], [/stairs/, 'escalones'], [/trapdoor|grate/, 'trampilla'], [/fence|bars|ladder|scaffold/, 'cerca'], [/door/, 'puerta'], [/_wall$/, 'muro'], [/sign$/, 'cartel'], [/banner_pattern|paper|book|map$|smithing_template|name_tag/, 'libro'], [/banner/, 'estandarte'], [/bookshelf|shelf/, 'cofre'], [/glass|_pane/, 'vidrio'], [/candle/, 'vela'], [/torch|end_rod|campfire|blaze_rod/, 'antorcha'], [/lantern/, 'farol'], [/leaves|azalea$|moss|bush/, 'hojas'], [/sapling|propagule/, 'brote'], [/tulip|dandelion|poppy|orchid|allium|bluet|daisy|cornflower|lily_of|sunflower|lilac|rose|peony|petals|wildflowers|flower$|blossom|eyeblossom|torchflower|coral/, 'flor'],
  [/fern|grass$|roots|vine|sprouts|seeds|cactus|lily|dripleaf|fungus|kelp|bamboo$|wart$|pickle|litter|lichen|plant|crop|pod|seagrass/, 'planta'], [/sword/, 'espada'], [/spear|trident|arrow|stick|bone$|_rod$/, 'lanza'], [/pickaxe/, 'pico'], [/axe|mace/, 'hacha'], [/shovel|brush/, 'pala'], [/_hoe|shears|flint_and/, 'azada'], [/bow$|fishing/, 'arco'], [/chestplate|armor|elytra|harness|saddle/, 'pechera'], [/leggings/, 'pantalones'], [/ingot|brick$|netherbrick|scrap/, 'lingote'], [/music_disc|disc_fragment/, 'disco'], [/chest_boat|boat|raft/, 'bote'], [/minecart|hopper|cauldron/, 'vagoneta'], [/rail$/, 'riel'], [/button|lever|pressure_plate|tripwire|comparator|repeater/, 'boton'], [/painting|frame|mirror|tv|window|poster/, 'cuadro'], [/skull|_head$|statue/, 'cabeza'], [/pot$|sherd|vase|bottle|bowl|breath/, 'jarron'], [/bundle|leather|hide|membrane/, 'saco'],
  [/dye$|dust|powder$|redstone$|bone_meal|ink_sac|_ball$|gunpowder|string|feather/, 'polvo'], [/diamond$|emerald$|quartz$|amethyst|shard|crystals?$|lazuli|coal$|nugget|raw_(iron|gold|copper)$|star$|pearl|eye$|clump|scute|shell|heart|tear|flint|cream|foot|compass|clock|honeycomb/, 'gema'], [/chest|barrel|shulker|cabinet|drawer|dresser|wardrobe|counter/, 'cofre'], [/table|desk|lectern|anvil|stonecutter|loom|grindstone|composter|enchant/, 'mesa'], [/furnace|smoker|jukebox|noteblock|piston|observer|dispenser|dropper|crafter|target|beacon|daylight|bulb|sensor|oven|fridge/, 'aparato']];
const cual = (item: string): keyof typeof D => { const id = item.replace(/^[^:]*:/, '').replace(/\.\d+$/, ''); if (/_carpet$|rug/.test(id)) return 'alfombra'; if (/_block$|_ore$|planks|_log$|_wood$/.test(id)) return 'bloque'; return REGLAS.find(([r]) => r.test(id))?.[1] ?? (item.startsWith('minecraft:') ? 'bloque' : 'silla'); };
const mezcla = (c: string, con: number, k: number) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * (1 - k) + con * k).toString(16).padStart(2, '0')).join('');
// Un solo trazo por color: la tienda enseña muchos a la vez
const TRAZOS = Object.fromEntries(Object.entries(D).map(([k, d]) => { const t: Record<string, string> = {}; d.split('/').forEach((f, y) => { for (let x = 0; x < f.length; ) { const c = f[x]; let w = 1; while (f[x + w] === c) w++; if (c !== '.') t[c] = (t[c] ?? '') + `M${x} ${y}h${w}v1.02h-${w}z`; x += w; } }); return [k, Object.entries(t)]; }));
export default function Icono({ item, tono = '#a87b4a' }: { item: string; tono?: string | null }) {
  if (/^deco:t(marco|fondo)_/.test(item)) { const [, k, n] = /^deco:t(marco|fondo)_(\d+)$/.exec(item)!; return <img className="foto-ropa" style={{ objectFit: 'contain' }} src={k === 'marco' ? urlMarco(Number(n), '#8a1a2e', '#e8ab35') : Number(n) < 100 ? `/tarjetas/ver-${n}.webp` : urlFondo(Number(n))} alt="" width={300} height={125} loading="lazy" />; }
  const accion = /^deco:t(anim|juntos)_/.exec(item); if (accion) return <svg viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">{accion[1] === 'anim' ? <><path d="M4 1h4v4H4z" fill="#d9a06a" /><path d="M4 1h4v1H4zM4 2h1v1H4z" fill="#4a2a1a" /><path d="M4 3h1v1H4zM7 3h1v1H7z" fill="#2b1a18" /><path d="M3 5h6v3H3zM1 4h2v2H1zM9 3h2v2H9z" fill={tono ?? '#e0762a'} /><path d="M1 3h1v1H1zM10 2h1v1h-1z" fill="#d9a06a" /><path d="M3 8h2v2H3zM7 8h2v2H7zM2 10h2v1H2zM8 10h2v1H8z" fill="#3a3550" /></> : <><path d="M2 2h3v1h2V2h3v1h1v3h-1v1H9v1H8v1H7v1H5V9H4V8H3V7H2V6H1V3h1z" fill={tono ?? '#e0355a'} /><path d="M3 3h1v1H3z" fill="#fff" /></>}</svg>;
  const deco = /^deco:(marco|fondo)_(\d+)$/.exec(item);
  if (deco) return deco[1] === 'fondo' ? <img className="foto-ropa" src={`/fondos/mini-${deco[2]}.webp`} alt="" width={180} height={240} loading="lazy" /> : <svg viewBox="-190 -190 380 380" aria-hidden="true" dangerouslySetInnerHTML={{ __html: dibujarMarco(Number(deco[2]), 0) }} />;
  const b = tono ?? '#a87b4a', c: Record<string, string> = { ...FIJO, a: b, A: mezcla(b, 0, .3), l: mezcla(b, 255, .28) };
  return <svg viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">{TRAZOS[cual(item)].map(([k, d]) => <path key={k} d={d} fill={c[k]} />)}</svg>;
}
