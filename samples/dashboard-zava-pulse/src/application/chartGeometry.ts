import { sankey, sankeyJustify } from 'd3-sankey';
import { type IDataset } from './contracts';
import { type IModel } from './model';

interface INode { id: string; side: 'region' | 'sleeve'; index: number; }
interface ILink { id: string; }
export interface IFlowGeometry {
  height: number;
  nodes: { node: INode; x0: number; x1: number; y0: number; y1: number; value: number }[];
  links: { id: string; source: INode; target: INode; path: string; width: number; value: number }[];
}

export function capitalGeometry(data: IDataset, model: IModel): IFlowGeometry {
  const nodes: INode[] = [
    ...data.regions.map((r, index) => ({ id: `region:${r.id}`, side: 'region' as const, index })).filter(n => model.sources[n.index] > 0),
    ...data.sleeves.map((s, index) => ({ id: `sleeve:${s.id}`, side: 'sleeve' as const, index })).filter(n => model.totals[n.index] > 0)
  ];
  const links: { id: string; source: string; target: string; value: number }[] = [];
  // D3 assigns its own index, so keep domain indices outside its mutable graph.
  const originals = new Map(nodes.map(node => [node.id, node]));
  model.links.forEach((row, i) => row.forEach((value, j) => {
    if (value > 0) links.push({ id: `${data.regions[i].id}:${data.sleeves[j].id}`,
      source: `region:${data.regions[i].id}`, target: `sleeve:${data.sleeves[j].id}`, value });
  }));
  if (!nodes.length || !links.length) throw new Error('Capital-flow layout requires positive, reconciled allocations.');
  const columnSize = Math.max(nodes.filter(n => n.side === 'region').length, nodes.filter(n => n.side === 'sleeve').length);
  const height = Math.max(180, columnSize * 32);
  const bandHeight = Math.min(height - 8, 96 + 17 * (columnSize - 1));
  const top = (height - bandHeight) / 2;
  const layout = sankey<INode, ILink>().nodeId(n => n.id).nodeAlign(sankeyJustify)
    .nodeSort(null).linkSort(null).nodeWidth(5).nodePadding(17)
    .extent([[0, top], [240, height - top]]);
  const graph = layout({ nodes: nodes.map(n => ({ ...n })), links: links.map(l => ({ ...l })) });
  // Preserve the reference's unequal column gaps while D3 owns values, widths and link stacking.
  for (const side of ['region', 'sleeve'] as const) {
    const column = graph.nodes.filter(node => node.side === side);
    const gap = side === 'region' ? 17 : 15;
    let position = (height - 96 - (column.length - 1) * gap) / 2;
    for (const node of column) {
      if (typeof node.value !== 'number') throw new Error(`Missing D3 node value: ${node.id}`);
      node.y0 = position;
      node.y1 = position + node.value / model.nav * 96;
      position = node.y1 + gap;
    }
  }
  layout.update(graph);
  const geometryNodes = graph.nodes.map(node => {
    const { x0, x1, y0, y1, value } = node;
    if (typeof x0 !== 'number' || typeof x1 !== 'number' || typeof y0 !== 'number' || typeof y1 !== 'number' ||
      typeof value !== 'number' || ![x0, x1, y0, y1, value].every(Number.isFinite) || value <= 0 || y1 <= y0) {
      throw new Error(`Invalid D3 capital-flow node: ${node.id}`);
    }
    const original = originals.get(node.id);
    if (!original) throw new Error(`Unknown D3 capital-flow node: ${node.id}`);
    return { node: original, x0, x1, y0, y1, value };
  });
  const geometryLinks = graph.links.map(link => {
    if (typeof link.source !== 'object' || typeof link.target !== 'object' || typeof link.width !== 'number' ||
      !Number.isFinite(link.width) || link.width <= 0 || typeof link.y0 !== 'number' || typeof link.y1 !== 'number') {
      throw new Error(`Invalid D3 capital-flow ribbon: ${link.id}`);
    }
    const a = link.y0 - link.width / 2, b = link.y1 - link.width / 2, h = link.width;
    const d = `M5 ${a} C94 ${a},146 ${b},235 ${b} v${h} C146 ${b + h},94 ${a + h},5 ${a + h} Z`;
    if (/NaN|Infinity/.test(d)) throw new Error(`Non-finite D3 capital-flow ribbon: ${link.id}`);
    const source = originals.get(link.source.id), target = originals.get(link.target.id);
    if (!source || !target) throw new Error(`Unknown D3 capital-flow endpoint: ${link.id}`);
    return { id: link.id, source, target, path: d, width: link.width, value: link.value };
  });
  return { height, nodes: geometryNodes, links: geometryLinks };
}
