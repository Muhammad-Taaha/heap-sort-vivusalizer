// app/page.tsx
"use client";

import { useState, useEffect, useRef, useCallback } from "react";

// ============================================================
// TYPES
// ============================================================
type AlgorithmType = "heapsort" | "buildheap" | "heapify" | "bubble" | "insertion" | "selection" | "select";
type ElementState = "default" | "comparing" | "swapping" | "sorted" | "pivot" | "heap-active" | "heap-inactive" | "current" | "minimum";

interface ArrayElement {
  value: number;
  state: ElementState;
  id: number;
}

interface Step {
  array: ArrayElement[];
  heapSize: number;
  activeLine: number;
  narrative: string;
  phase: string;
  highlightNodes?: number[];
  swapNodes?: [number, number];
}

// ============================================================
// ALGORITHM STEP GENERATORS
// ============================================================

function generateHeapSortSteps(inputArray: number[]): Step[] {
  const steps: Step[] = [];
  // 1-based indexing: arr[0] unused, arr[1..n] is the heap
  const arr = [0, ...inputArray];
  const n = inputArray.length;

  const makeElements = (
    arr: number[],
    heapSize: number,
    states: Record<number, ElementState> = {}
  ): ArrayElement[] => {
    return arr.slice(1).map((v, i) => {
      const idx = i + 1;
      let state: ElementState = "default";
      if (states[idx]) state = states[idx];
      else if (idx > heapSize) state = "sorted";
      return { value: v, state, id: idx };
    });
  };

  const heapify = (arr: number[], i: number, m: number) => {
    steps.push({
      array: makeElements(arr, m, { [i]: "current" }),
      heapSize: m,
      activeLine: 0,
      narrative: `HEAPIFY called on node at index ${i} (value=${arr[i]}) with heap size=${m}`,
      phase: "HEAPIFY",
    });

    const l = 2 * i;
    const r = 2 * i + 1;
    let max = i;

    steps.push({
      array: makeElements(arr, m, { [i]: "current" }),
      heapSize: m,
      activeLine: 1,
      narrative: `Computing left child: LEFT(${i}) = ${l}`,
      phase: "HEAPIFY",
    });

    steps.push({
      array: makeElements(arr, m, { [i]: "current" }),
      heapSize: m,
      activeLine: 2,
      narrative: `Computing right child: RIGHT(${i}) = ${r}`,
      phase: "HEAPIFY",
    });

    if (l <= m) {
      const states: Record<number, ElementState> = { [i]: "current", [l]: "comparing" };
      steps.push({
        array: makeElements(arr, m, states),
        heapSize: m,
        activeLine: 4,
        narrative: `Checking left child: A[${l}]=${arr[l]} > A[${max}]=${arr[max]}? ${arr[l] > arr[max] ? "YES" : "NO"}`,
        phase: "HEAPIFY",
      });
      if (arr[l] > arr[max]) {
        max = l;
        steps.push({
          array: makeElements(arr, m, { [i]: "current", [max]: "comparing" }),
          heapSize: m,
          activeLine: 5,
          narrative: `Left child is larger. Setting max = ${l}`,
          phase: "HEAPIFY",
        });
      }
    }

    if (r <= m) {
      const states: Record<number, ElementState> = { [i]: "current", [r]: "comparing", [max]: "comparing" };
      steps.push({
        array: makeElements(arr, m, states),
        heapSize: m,
        activeLine: 6,
        narrative: `Checking right child: A[${r}]=${arr[r]} > A[${max}]=${arr[max]}? ${arr[r] > arr[max] ? "YES" : "NO"}`,
        phase: "HEAPIFY",
      });
      if (arr[r] > arr[max]) {
        max = r;
        steps.push({
          array: makeElements(arr, m, { [i]: "current", [max]: "comparing" }),
          heapSize: m,
          activeLine: 7,
          narrative: `Right child is larger. Setting max = ${r}`,
          phase: "HEAPIFY",
        });
      }
    }

    if (max !== i) {
      steps.push({
        array: makeElements(arr, m, { [i]: "swapping", [max]: "swapping" }),
        heapSize: m,
        activeLine: 9,
        swapNodes: [i, max],
        narrative: `max(${max}) ≠ i(${i}), so SWAP A[${i}]=${arr[i]} with A[${max}]=${arr[max]} to maintain Max-Heap order`,
        phase: "HEAPIFY",
      });
      [arr[i], arr[max]] = [arr[max], arr[i]];
      steps.push({
        array: makeElements(arr, m, { [i]: "comparing", [max]: "comparing" }),
        heapSize: m,
        activeLine: 10,
        narrative: `After swap: A[${i}]=${arr[i]}, A[${max}]=${arr[max]}. Recursing on index ${max}`,
        phase: "HEAPIFY",
      });
      heapify(arr, max, m);
    } else {
      steps.push({
        array: makeElements(arr, m, { [i]: "current" }),
        heapSize: m,
        activeLine: 8,
        narrative: `max(${max}) = i(${i}). Heap property satisfied at node ${i}. No swap needed.`,
        phase: "HEAPIFY",
      });
    }
  };

  // BUILD-HEAP phase
  steps.push({
    array: makeElements(arr, n),
    heapSize: n,
    activeLine: -1,
    narrative: `Starting BUILD-HEAP on array [${inputArray.join(", ")}]. We start from index ⌊n/2⌋ = ${Math.floor(n / 2)} down to 1, calling HEAPIFY on each non-leaf node.`,
    phase: "BUILD-HEAP",
  });

  for (let i = Math.floor(n / 2); i >= 1; i--) {
    steps.push({
      array: makeElements(arr, n, { [i]: "current" }),
      heapSize: n,
      activeLine: 0,
      narrative: `BUILD-HEAP: Calling HEAPIFY on node ${i} (value=${arr[i]})`,
      phase: "BUILD-HEAP",
    });
    heapify(arr, i, n);
  }

  steps.push({
    array: makeElements(arr, n),
    heapSize: n,
    activeLine: -1,
    narrative: `✅ BUILD-HEAP complete! The array is now a valid Max-Heap with root A[1]=${arr[1]} (the maximum). Starting extraction phase...`,
    phase: "BUILD-HEAP Complete",
  });

  // HEAPSORT extraction phase
  let m = n;
  while (m >= 2) {
    steps.push({
      array: makeElements(arr, m, { [1]: "swapping", [m]: "swapping" }),
      heapSize: m,
      activeLine: 4,
      swapNodes: [1, m],
      narrative: `HEAPSORT: Swap root A[1]=${arr[1]} (maximum) with last heap element A[${m}]=${arr[m]}. This places the maximum at its sorted position.`,
      phase: "HEAPSORT",
    });
    [arr[1], arr[m]] = [arr[m], arr[1]];
    m--;
    steps.push({
      array: makeElements(arr, m, {}),
      heapSize: m,
      activeLine: 5,
      narrative: `Heap size reduced: m = ${m}. A[${m + 1}]=${arr[m + 1]} is now in its final sorted position.`,
      phase: "HEAPSORT",
    });
    if (m >= 2) {
      steps.push({
        array: makeElements(arr, m, { [1]: "current" }),
        heapSize: m,
        activeLine: 6,
        narrative: `Calling HEAPIFY(A, 1, ${m}) to restore max-heap property after placing ${arr[m + 1]} in sorted position.`,
        phase: "HEAPSORT",
      });
      heapify(arr, 1, m);
    }
  }

  steps.push({
    array: makeElements(arr, 0),
    heapSize: 0,
    activeLine: -1,
    narrative: `🎉 HEAPSORT COMPLETE! Array is fully sorted: [${arr.slice(1).join(", ")}]. Total complexity: O(n log n) — BUILD-HEAP is O(n) + n extractions each costing O(log n).`,
    phase: "COMPLETE",
  });

  return steps;
}

function generateSelectSteps(inputArray: number[], k: number): Step[] {
  const steps: Step[] = [];
  const workArr = [...inputArray];

  const makeElements = (arr: number[], states: Record<number, ElementState> = {}): ArrayElement[] =>
    arr.map((v, i) => ({ value: v, state: states[i] ?? "default", id: i }));

  const partition = (arr: number[], p: number, r: number): number => {
    const pivotIdx = Math.floor((p + r) / 2);
    const x = arr[pivotIdx];

    steps.push({
      array: makeElements(arr, { [pivotIdx]: "pivot" }),
      heapSize: arr.length,
      activeLine: 3,
      narrative: `CHOOSE PIVOT: Selected pivot x=${x} at index ${pivotIdx}. Now partitioning array around this pivot.`,
      phase: "SELECT - Partition",
    });

    // Move pivot to start
    [arr[p], arr[pivotIdx]] = [arr[pivotIdx], arr[p]];
    let storeIdx = p + 1;

    for (let j = p + 1; j <= r; j++) {
      steps.push({
        array: makeElements(arr, { [p]: "pivot", [j]: "comparing" }),
        heapSize: arr.length,
        activeLine: 4,
        narrative: `Comparing A[${j}]=${arr[j]} with pivot x=${x}. ${arr[j] <= x ? `${arr[j]} ≤ ${x}, move to left partition.` : `${arr[j]} > ${x}, stays in right partition.`}`,
        phase: "SELECT - Partition",
      });
      if (arr[j] <= x) {
        [arr[storeIdx], arr[j]] = [arr[j], arr[storeIdx]];
        storeIdx++;
      }
    }

    const finalPivotIdx = storeIdx - 1;
    [arr[p], arr[finalPivotIdx]] = [arr[finalPivotIdx], arr[p]];

    steps.push({
      array: makeElements(arr, { [finalPivotIdx]: "pivot" }),
      heapSize: arr.length,
      activeLine: 4,
      narrative: `Partition complete. Pivot x=${x} is at index ${finalPivotIdx}. Elements left of it are ≤ ${x}, elements right are > ${x}.`,
      phase: "SELECT - Partition",
    });

    return finalPivotIdx;
  };

  const select = (arr: number[], p: number, r: number, kk: number, depth: number) => {
    steps.push({
      array: makeElements(arr),
      heapSize: arr.length,
      activeLine: 1,
      narrative: `SELECT(p=${p}, r=${r}, k=${kk}): Looking for the ${kk}-th smallest element in subarray of size ${r - p + 1}. Recursive depth: ${depth}.`,
      phase: "SELECT",
    });

    if (p === r) {
      steps.push({
        array: makeElements(arr, { [p]: "pivot" }),
        heapSize: arr.length,
        activeLine: 2,
        narrative: `Base case: p=r=${p}. Only one element: A[${p}]=${arr[p]}. This IS the ${kk}-th smallest element!`,
        phase: "SELECT",
      });
      return arr[p];
    }

    const q = partition(arr, p, r);
    const rank_x = q - p + 1;

    steps.push({
      array: makeElements(arr, { [q]: "pivot" }),
      heapSize: arr.length,
      activeLine: 5,
      narrative: `Pivot rank_x = q - p + 1 = ${q} - ${p} + 1 = ${rank_x}. We want k=${kk}. ${kk === rank_x ? "Found it!" : kk < rank_x ? "Search left half." : "Search right half."}`,
      phase: "SELECT",
    });

    if (kk === rank_x) {
      steps.push({
        array: makeElements(arr, { [q]: "pivot" }),
        heapSize: arr.length,
        activeLine: 7,
        narrative: `🎯 k=${kk} equals rank_x=${rank_x}. The ${k}-th smallest element is ${arr[q]}! Sieve technique: eliminated a constant fraction each phase → T(n) = 2n = O(n).`,
        phase: "SELECT - FOUND",
      });
      return arr[q];
    }

    if (kk < rank_x) {
      steps.push({
        array: makeElements(arr, { [q]: "pivot" }),
        heapSize: arr.length,
        activeLine: 9,
        narrative: `k=${kk} < rank_x=${rank_x}. Recurse on LEFT subarray [${p}..${q - 1}], size=${q - p}. Eliminated right half → geometric series convergence!`,
        phase: "SELECT - Recurse Left",
      });
      return select(arr, p, q - 1, kk, depth + 1);
    } else {
      const newK = kk - rank_x;
      steps.push({
        array: makeElements(arr, { [q]: "pivot" }),
        heapSize: arr.length,
        activeLine: 10,
        narrative: `k=${kk} > rank_x=${rank_x}. Recurse on RIGHT subarray [${q + 1}..${r}] with new k=${newK}. Eliminated left half → T(n) = T(n/2) + n → O(n)!`,
        phase: "SELECT - Recurse Right",
      });
      return select(arr, q + 1, r, newK, depth + 1);
    }
  };

  select(workArr, 0, workArr.length - 1, k, 0);
  return steps;
}

function generateBubbleSortSteps(inputArray: number[]): Step[] {
  const steps: Step[] = [];
  const arr = [...inputArray];
  const n = arr.length;

  const makeElements = (arr: number[], states: Record<number, ElementState> = {}): ArrayElement[] =>
    arr.map((v, i) => ({ value: v, state: states[i] ?? "default", id: i }));

  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < n - 1 - i; j++) {
      const sortedStates: Record<number, ElementState> = {};
      for (let s = n - i; s < n; s++) sortedStates[s] = "sorted";
      sortedStates[j] = "comparing";
      sortedStates[j + 1] = "comparing";

      steps.push({
        array: makeElements(arr, sortedStates),
        heapSize: n,
        activeLine: j,
        narrative: `Pass ${i + 1}: Comparing A[${j}]=${arr[j]} and A[${j + 1}]=${arr[j + 1]}. ${arr[j] > arr[j + 1] ? "Out of order! Swapping." : "In order, no swap."}`,
        phase: `Bubble Sort Pass ${i + 1}`,
      });

      if (arr[j] > arr[j + 1]) {
        [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
        const swapStates: Record<number, ElementState> = { ...sortedStates, [j]: "swapping", [j + 1]: "swapping" };
        steps.push({
          array: makeElements(arr, swapStates),
          heapSize: n,
          activeLine: j,
          narrative: `Swapped! A[${j}]=${arr[j]} and A[${j + 1}]=${arr[j + 1]}`,
          phase: `Bubble Sort Pass ${i + 1}`,
        });
      }
    }
    const finalStates: Record<number, ElementState> = {};
    for (let s = n - 1 - i; s < n; s++) finalStates[s] = "sorted";
    steps.push({
      array: makeElements(arr, finalStates),
      heapSize: n,
      activeLine: -1,
      narrative: `Pass ${i + 1} complete. A[${n - 1 - i}]=${arr[n - 1 - i]} is now in its correct sorted position.`,
      phase: `Bubble Sort Pass ${i + 1} Complete`,
    });
  }

  const sortedAll: Record<number, ElementState> = {};
  arr.forEach((_, i) => (sortedAll[i] = "sorted"));
  steps.push({
    array: makeElements(arr, sortedAll),
    heapSize: n,
    activeLine: -1,
    narrative: `🎉 Bubble Sort complete! Sorted array: [${arr.join(", ")}]. Time complexity: O(n²) — n passes, each scanning up to n elements.`,
    phase: "COMPLETE",
  });

  return steps;
}

function generateInsertionSortSteps(inputArray: number[]): Step[] {
  const steps: Step[] = [];
  const arr = [...inputArray];
  const n = arr.length;

  const makeElements = (arr: number[], states: Record<number, ElementState> = {}): ArrayElement[] =>
    arr.map((v, i) => ({ value: v, state: states[i] ?? "default", id: i }));

  for (let i = 1; i < n; i++) {
    const key = arr[i];
    const sortedStates: Record<number, ElementState> = {};
    for (let s = 0; s < i; s++) sortedStates[s] = "sorted";
    sortedStates[i] = "current";

    steps.push({
      array: makeElements(arr, sortedStates),
      heapSize: n,
      activeLine: i,
      narrative: `Inserting A[${i}]=${key} into sorted subarray A[0..${i - 1}]=[${arr.slice(0, i).join(", ")}]`,
      phase: `Insertion Sort — i=${i}`,
    });

    let j = i - 1;
    while (j >= 0 && arr[j] > key) {
      const states: Record<number, ElementState> = {};
      for (let s = 0; s <= i; s++) states[s] = s <= j ? "sorted" : s === j + 1 ? "comparing" : "default";
      states[j] = "comparing";

      steps.push({
        array: makeElements(arr, states),
        heapSize: n,
        activeLine: j,
        narrative: `A[${j}]=${arr[j]} > ${key}. Shifting A[${j}] one position right.`,
        phase: `Insertion Sort — i=${i}`,
      });

      arr[j + 1] = arr[j];
      j--;
    }

    arr[j + 1] = key;
    const finalStates: Record<number, ElementState> = {};
    for (let s = 0; s <= i; s++) finalStates[s] = "sorted";

    steps.push({
      array: makeElements(arr, finalStates),
      heapSize: n,
      activeLine: -1,
      narrative: `Placed ${key} at position ${j + 1}. Sorted subarray: [${arr.slice(0, i + 1).join(", ")}]`,
      phase: `Insertion Sort — i=${i} Complete`,
    });
  }

  const sortedAll: Record<number, ElementState> = {};
  arr.forEach((_, i) => (sortedAll[i] = "sorted"));
  steps.push({
    array: makeElements(arr, sortedAll),
    heapSize: n,
    activeLine: -1,
    narrative: `🎉 Insertion Sort complete! Sorted: [${arr.join(", ")}]. Complexity: O(n²) worst case, O(n) best case (nearly sorted).`,
    phase: "COMPLETE",
  });

  return steps;
}

function generateSelectionSortSteps(inputArray: number[]): Step[] {
  const steps: Step[] = [];
  const arr = [...inputArray];
  const n = arr.length;

  const makeElements = (arr: number[], states: Record<number, ElementState> = {}): ArrayElement[] =>
    arr.map((v, i) => ({ value: v, state: states[i] ?? "default", id: i }));

  for (let i = 0; i < n - 1; i++) {
    let minIdx = i;
    const startStates: Record<number, ElementState> = {};
    for (let s = 0; s < i; s++) startStates[s] = "sorted";
    startStates[i] = "minimum";

    steps.push({
      array: makeElements(arr, startStates),
      heapSize: n,
      activeLine: i,
      narrative: `Selection Sort pass ${i + 1}: Finding minimum in A[${i}..${n - 1}]. Current minimum candidate: A[${minIdx}]=${arr[minIdx]}`,
      phase: `Selection Sort Pass ${i + 1}`,
    });

    for (let j = i + 1; j < n; j++) {
      const states: Record<number, ElementState> = { ...startStates, [minIdx]: "minimum", [j]: "comparing" };

      steps.push({
        array: makeElements(arr, states),
        heapSize: n,
        activeLine: j,
        narrative: `Comparing A[${j}]=${arr[j]} with current minimum A[${minIdx}]=${arr[minIdx]}. ${arr[j] < arr[minIdx] ? `${arr[j]} < ${arr[minIdx]}! New minimum found.` : "No change."}`,
        phase: `Selection Sort Pass ${i + 1}`,
      });

      if (arr[j] < arr[minIdx]) {
        minIdx = j;
      }
    }

    if (minIdx !== i) {
      const swapStates: Record<number, ElementState> = {};
      for (let s = 0; s < i; s++) swapStates[s] = "sorted";
      swapStates[i] = "swapping";
      swapStates[minIdx] = "swapping";

      steps.push({
        array: makeElements(arr, swapStates),
        heapSize: n,
        activeLine: -1,
        narrative: `Swapping minimum A[${minIdx}]=${arr[minIdx]} with A[${i}]=${arr[i]}`,
        phase: `Selection Sort Pass ${i + 1}`,
      });
      [arr[i], arr[minIdx]] = [arr[minIdx], arr[i]];
    }

    const afterStates: Record<number, ElementState> = {};
    for (let s = 0; s <= i; s++) afterStates[s] = "sorted";
    steps.push({
      array: makeElements(arr, afterStates),
      heapSize: n,
      activeLine: -1,
      narrative: `Pass ${i + 1} complete. A[${i}]=${arr[i]} is in its correct sorted position.`,
      phase: `Selection Sort Pass ${i + 1} Complete`,
    });
  }

  const sortedAll: Record<number, ElementState> = {};
  arr.forEach((_, i) => (sortedAll[i] = "sorted"));
  steps.push({
    array: makeElements(arr, sortedAll),
    heapSize: n,
    activeLine: -1,
    narrative: `🎉 Selection Sort complete! Sorted: [${arr.join(", ")}]. Complexity: O(n²) — always n(n-1)/2 comparisons regardless of input.`,
    phase: "COMPLETE",
  });

  return steps;
}

// ============================================================
// TREE VISUALIZATION COMPONENT
// ============================================================
interface TreeNode {
  index: number; // 1-based
  value: number;
  x: number;
  y: number;
  state: ElementState;
}

function buildTreeLayout(elements: ArrayElement[], heapSize: number): TreeNode[] {
  if (heapSize === 0) return [];
  const nodes: TreeNode[] = [];
  const W = 500;
  const levelHeight = 70;

  const getX = (idx: number): number => {
    let level = Math.floor(Math.log2(idx));
    let posInLevel = idx - Math.pow(2, level);
    let nodesInLevel = Math.pow(2, level);
    let spacing = W / (nodesInLevel + 1);
    return spacing * (posInLevel + 1);
  };

  const getY = (idx: number): number => {
    let level = Math.floor(Math.log2(idx));
    return 30 + level * levelHeight;
  };

  for (let i = 1; i <= Math.min(heapSize, elements.length); i++) {
    const el = elements[i - 1];
    nodes.push({
      index: i,
      value: el.value,
      x: getX(i),
      y: getY(i),
      state: el.state,
    });
  }

  return nodes;
}

const NODE_COLORS: Record<ElementState, string> = {
  default: "#1e293b",
  comparing: "#d97706",
  swapping: "#dc2626",
  sorted: "#16a34a",
  pivot: "#7c3aed",
  "heap-active": "#0891b2",
  "heap-inactive": "#374151",
  current: "#0891b2",
  minimum: "#ea580c",
};

const NODE_BORDER: Record<ElementState, string> = {
  default: "#475569",
  comparing: "#f59e0b",
  swapping: "#ef4444",
  sorted: "#22c55e",
  pivot: "#a855f7",
  "heap-active": "#06b6d4",
  "heap-inactive": "#6b7280",
  current: "#06b6d4",
  minimum: "#f97316",
};

function TreeVisualization({ elements, heapSize }: { elements: ArrayElement[]; heapSize: number }) {
  const nodes = buildTreeLayout(elements, heapSize);
  if (nodes.length === 0) return (
    <div className="flex items-center justify-center h-48 text-slate-500 text-sm">
      No active heap nodes
    </div>
  );

  const maxY = Math.max(...nodes.map(n => n.y)) + 40;
  const svgH = Math.max(maxY, 120);

  return (
    <svg viewBox={`0 0 500 ${svgH}`} className="w-full" style={{ maxHeight: 280 }}>
      {/* Edges */}
      {nodes.map(node => {
        const leftIdx = 2 * node.index;
        const rightIdx = 2 * node.index + 1;
        const left = nodes.find(n => n.index === leftIdx);
        const right = nodes.find(n => n.index === rightIdx);
        return (
          <g key={`edges-${node.index}`}>
            {left && (
              <line
                x1={node.x} y1={node.y}
                x2={left.x} y2={left.y}
                stroke="#334155" strokeWidth="1.5"
              />
            )}
            {right && (
              <line
                x1={node.x} y1={node.y}
                x2={right.x} y2={right.y}
                stroke="#334155" strokeWidth="1.5"
              />
            )}
          </g>
        );
      })}
      {/* Nodes */}
      {nodes.map(node => (
        <g key={`node-${node.index}`}>
          <circle
            cx={node.x} cy={node.y} r={18}
            fill={NODE_COLORS[node.state]}
            stroke={NODE_BORDER[node.state]}
            strokeWidth="2"
            style={{ filter: node.state !== "default" ? "drop-shadow(0 0 6px rgba(99,102,241,0.5))" : "none" }}
          />
          <text
            x={node.x} y={node.y}
            textAnchor="middle" dominantBaseline="central"
            fontSize="11" fontWeight="700" fill="white"
            fontFamily="JetBrains Mono, monospace"
          >
            {node.value}
          </text>
          <text
            x={node.x} y={node.y - 24}
            textAnchor="middle"
            fontSize="8" fill="#64748b"
            fontFamily="JetBrains Mono, monospace"
          >
            [{node.index}]
          </text>
        </g>
      ))}
    </svg>
  );
}

// ============================================================
// PSEUDOCODE PANELS
// ============================================================
const PSEUDOCODE: Record<string, { title: string; lines: string[] }> = {
  heapsort: {
    title: "HEAPSORT",
    lines: [
      "HEAPSORT(array A, int n)",
      "  BUILD-HEAP(A, n)",
      "  m ← n",
      "  while (m ≥ 2)",
      "    SWAP(A[1], A[m])    // Move max to sorted",
      "    m ← m − 1          // Shrink heap",
      "    HEAPIFY(A, 1, m)   // Restore heap",
    ],
  },
  buildheap: {
    title: "BUILD-HEAP",
    lines: [
      "BUILDHEAP(array A, int n)",
      "  for i ← ⌊n/2⌋ downto 1",
      "    do",
      "      HEAPIFY(A, i, n)",
    ],
  },
  heapify: {
    title: "HEAPIFY",
    lines: [
      "HEAPIFY(array A, int i, int m)",
      "  l ← LEFT(i)  = 2i",
      "  r ← RIGHT(i) = 2i+1",
      "  max ← i",
      "  if (l ≤ m) and (A[l] > A[max])",
      "    then max ← l",
      "  if (r ≤ m) and (A[r] > A[max])",
      "    then max ← r",
      "  if (max ≠ i)",
      "    then SWAP(A[i], A[max])",
      "         HEAPIFY(A, max, m)",
    ],
  },
  select: {
    title: "SELECT",
    lines: [
      "SELECT(array A, int p, int r, int k)",
      "  if (p = r)",
      "    then return A[p]",
      "  else x ← CHOOSE_PIVOT(A, p, r)",
      "    q ← PARTITION(A, p, r, x)",
      "    rank_x ← (q − p + 1)",
      "    if k = rank_x",
      "      then return x",
      "    if k < rank_x",
      "      then return SELECT(A, p, q−1, k)",
      "    else return SELECT(A, q+1, r, k−rank_x)",
    ],
  },
  bubble: {
    title: "BUBBLE SORT",
    lines: [
      "BUBBLE-SORT(array A, int n)",
      "  for i ← 0 to n−2",
      "    for j ← 0 to n−2−i",
      "      if A[j] > A[j+1]",
      "        SWAP(A[j], A[j+1])",
    ],
  },
  insertion: {
    title: "INSERTION SORT",
    lines: [
      "INSERTION-SORT(array A, int n)",
      "  for i ← 1 to n−1",
      "    key ← A[i]",
      "    j ← i − 1",
      "    while j ≥ 0 and A[j] > key",
      "      A[j+1] ← A[j]",
      "      j ← j − 1",
      "    A[j+1] ← key",
    ],
  },
  selection: {
    title: "SELECTION SORT",
    lines: [
      "SELECTION-SORT(array A, int n)",
      "  for i ← 0 to n−2",
      "    minIdx ← i",
      "    for j ← i+1 to n−1",
      "      if A[j] < A[minIdx]",
      "        minIdx ← j",
      "    SWAP(A[i], A[minIdx])",
    ],
  },
};

// ============================================================
// COMPLEXITY DASHBOARD
// ============================================================
const COMPLEXITY_DATA: Record<AlgorithmType, {
  time: string; space: string; best: string; worst: string; avg: string;
  details: string[]; recurrence?: string;
}> = {
  heapsort: {
    time: "O(n log n)", space: "O(1)", best: "O(n log n)", worst: "O(n log n)", avg: "O(n log n)",
    recurrence: "BUILD-HEAP: O(n) + n × HEAPIFY: O(log n)",
    details: [
      "BUILD-HEAP runs in Θ(n) — geometric series proof",
      "Each of n extractions calls HEAPIFY: O(log n)",
      "Total: O(n) + n·O(log n) = O(n log n)",
      "In-place sort: O(1) extra space",
      "NOT stable — equal elements may reorder",
    ],
  },
  buildheap: {
    time: "O(n)", space: "O(1)", best: "O(n)", worst: "O(n)", avg: "O(n)",
    recurrence: "T(n) = 2ʰ·Σ(j/2ʲ) ≤ 2ʰ·2 = 2ʰ⁺¹ ≤ n+1",
    details: [
      "Starts at ⌊n/2⌋, calls HEAPIFY downward",
      "Level j: 2^(h-j) nodes, each sifts down j levels",
      "Total: Σ j·2^(h-j) = 2ʰ·Σ(j/2ʲ) ≤ 2·2ʰ = O(n)",
      "87.5% of nodes are in bottom 3 levels!",
      "Counter-intuitive: complex algorithm, linear time",
    ],
  },
  heapify: {
    time: "O(log n)", space: "O(log n)", best: "O(1)", worst: "O(log n)", avg: "O(log n)",
    recurrence: "1 × log n = O(log n)",
    details: [
      "Sifts element down at most h = O(log n) levels",
      "Each level: O(1) comparisons with 2 children",
      "Best case O(1): root already satisfies heap order",
      "Swap with LARGER child to maintain max-heap",
      "Complete binary tree guarantees O(log n) height",
    ],
  },
  select: {
    time: "O(n)", space: "O(log n)", best: "O(n)", worst: "O(n²)", avg: "O(n)",
    recurrence: "T(n) = T(n/2) + n → T(n) = 2n = O(n)",
    details: [
      "SIEVE TECHNIQUE: eliminate constant fraction each phase",
      "Recurrence: T(n) = T(n/2) + n",
      "Expansion: n + n/2 + n/4 + ··· = n·Σ(1/2)ⁱ",
      "Geometric series: Σ(1/2)ⁱ = 1/(1-1/2) = 2",
      "Therefore: T(n) = n·2 = 2n = O(n)",
      "log n passes but convergent series → linear!",
    ],
  },
  bubble: {
    time: "O(n²)", space: "O(1)", best: "O(n)", worst: "O(n²)", avg: "O(n²)",
    details: [
      "n-1 passes over the array",
      "Each pass bubbles largest unsorted to end",
      "Best case O(n): already sorted (with flag)",
      "Worst case: reverse sorted array",
      "Simple but inefficient for large arrays",
    ],
  },
  insertion: {
    time: "O(n²)", space: "O(1)", best: "O(n)", worst: "O(n²)", avg: "O(n²)",
    details: [
      "Maintains sorted left subarray",
      "Each element inserted into correct position",
      "Best case O(n): already sorted input",
      "Efficient for small or nearly-sorted arrays",
      "Stable sort: preserves relative order",
    ],
  },
  selection: {
    time: "O(n²)", space: "O(1)", best: "O(n²)", worst: "O(n²)", avg: "O(n²)",
    details: [
      "Always makes n(n-1)/2 comparisons",
      "Finds minimum in unsorted portion each pass",
      "At most n-1 swaps (good for high swap cost)",
      "NOT adaptive: same time for any input",
      "Simple but always O(n²) regardless",
    ],
  },
};

// ============================================================
// MAIN COMPONENT
// ============================================================
const DEFAULT_ARRAY = [87, 57, 44, 12, 15, 19, 23];
const DEFAULT_ARRAY_STR = DEFAULT_ARRAY.join(", ");

export default function DSAVisualizer() {
  const [algorithm, setAlgorithm] = useState<AlgorithmType>("heapsort");
  const [steps, setSteps] = useState<Step[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(600);
  const [arrayInput, setArrayInput] = useState(DEFAULT_ARRAY_STR);
  const [kInput, setKInput] = useState("4");
  const [error, setError] = useState("");
  const [showTree, setShowTree] = useState(true);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const generateSteps = useCallback(() => {
    setError("");
    try {
      const arr = arrayInput.split(",").map(s => {
        const n = parseInt(s.trim());
        if (isNaN(n)) throw new Error("Invalid number");
        return n;
      });
      if (arr.length < 2 || arr.length > 12) throw new Error("Array must have 2–12 elements");

      let newSteps: Step[] = [];
      if (algorithm === "heapsort" || algorithm === "buildheap" || algorithm === "heapify") {
        newSteps = generateHeapSortSteps(arr);
      } else if (algorithm === "select") {
        const k = parseInt(kInput);
        if (isNaN(k) || k < 1 || k > arr.length) throw new Error(`k must be 1–${arr.length}`);
        newSteps = generateSelectSteps(arr, k);
      } else if (algorithm === "bubble") {
        newSteps = generateBubbleSortSteps(arr);
      } else if (algorithm === "insertion") {
        newSteps = generateInsertionSortSteps(arr);
      } else if (algorithm === "selection") {
        newSteps = generateSelectionSortSteps(arr);
      }
      setSteps(newSteps);
      setCurrentStep(0);
      setIsPlaying(false);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Invalid input");
    }
  }, [algorithm, arrayInput, kInput]);

  useEffect(() => {
    generateSteps();
  }, [algorithm]);

  useEffect(() => {
    if (isPlaying) {
      intervalRef.current = setInterval(() => {
        setCurrentStep(prev => {
          if (prev >= steps.length - 1) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, speed);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [isPlaying, speed, steps.length]);

  const step = steps[currentStep];
  const isHeapBased = ["heapsort", "buildheap", "heapify"].includes(algorithm);
  const pseudoKey = algorithm === "buildheap" || algorithm === "heapify" ? "heapify" : algorithm;
  const pseudo = PSEUDOCODE[pseudoKey] ?? PSEUDOCODE.heapify;
  const complexity = COMPLEXITY_DATA[algorithm];

  const stateLabel: Record<ElementState, string> = {
    default: "Default",
    comparing: "Comparing",
    swapping: "Swapping",
    sorted: "Sorted",
    pivot: "Pivot",
    "heap-active": "Heap Active",
    "heap-inactive": "Heap Done",
    current: "Current",
    minimum: "Minimum",
  };

  const stateBg: Record<ElementState, string> = {
    default: "bg-slate-700 border-slate-500 text-slate-100",
    comparing: "bg-amber-700 border-amber-400 text-amber-100",
    swapping: "bg-red-700 border-red-400 text-red-100",
    sorted: "bg-green-700 border-green-400 text-green-100",
    pivot: "bg-violet-700 border-violet-400 text-violet-100",
    "heap-active": "bg-cyan-700 border-cyan-400 text-cyan-100",
    "heap-inactive": "bg-gray-700 border-gray-500 text-gray-300",
    current: "bg-cyan-700 border-cyan-400 text-cyan-100",
    minimum: "bg-orange-700 border-orange-400 text-orange-100",
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100" style={{ fontFamily: "'Inter', sans-serif" }}>
      {/* HEADER */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-50">
        <div className="max-w-screen-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">DSA</span>
            </div>
            <div>
              <h1 className="text-base font-bold text-white leading-none">Algorithm Visualizer</h1>
              <p className="text-xs text-slate-400">Step-by-Step · Heap Sort · Selection · Sorting</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 font-mono">
              Step {currentStep + 1} / {steps.length}
            </span>
          </div>
        </div>
      </header>

      <div className="max-w-screen-2xl mx-auto px-4 py-4 grid grid-cols-1 xl:grid-cols-[260px_1fr_280px] gap-4">

        {/* ========== LEFT SIDEBAR ========== */}
        <aside className="space-y-4">
          {/* Algorithm Selector */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-3">Algorithm</h2>
            <div className="space-y-1">
              {[
                { id: "heapsort", label: "Heap Sort", badge: "O(n log n)" },
                { id: "buildheap", label: "Build Heap", badge: "O(n)" },
                { id: "heapify", label: "Heapify (Max)", badge: "O(log n)" },
                { id: "select", label: "SELECT (Median)", badge: "O(n)" },
                { id: "bubble", label: "Bubble Sort", badge: "O(n²)" },
                { id: "insertion", label: "Insertion Sort", badge: "O(n²)" },
                { id: "selection", label: "Selection Sort", badge: "O(n²)" },
              ].map(a => (
                <button
                  key={a.id}
                  onClick={() => setAlgorithm(a.id as AlgorithmType)}
                  className={`w-full text-left px-3 py-2 rounded-lg flex items-center justify-between transition-all text-sm ${
                    algorithm === a.id
                      ? "bg-indigo-600 text-white"
                      : "hover:bg-slate-800 text-slate-300"
                  }`}
                >
                  <span className="font-medium">{a.label}</span>
                  <span className={`text-xs font-mono px-1.5 py-0.5 rounded ${
                    algorithm === a.id ? "bg-indigo-500 text-indigo-100" : "bg-slate-800 text-slate-400"
                  }`}>{a.badge}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Input Controls */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
            <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Input</h2>
            <div>
              <label className="text-xs text-slate-400 mb-1 block">Array (comma-separated, 2–12 elements)</label>
              <input
                type="text"
                value={arrayInput}
                onChange={e => setArrayInput(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm font-mono text-white focus:outline-none focus:border-indigo-500"
                placeholder="e.g. 87, 57, 44, 12, 15, 19, 23"
              />
            </div>
            {algorithm === "select" && (
              <div>
                <label className="text-xs text-slate-400 mb-1 block">k (find k-th smallest)</label>
                <input
                  type="number"
                  value={kInput}
                  onChange={e => setKInput(e.target.value)}
                  min={1}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm font-mono text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            )}
            {error && <p className="text-red-400 text-xs">{error}</p>}
            <button
              onClick={generateSteps}
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg py-2 text-sm font-semibold transition-colors"
            >
              Generate Steps
            </button>
            <button
              onClick={() => {
                const presets = [
                  "87, 57, 44, 12, 15, 19, 23",
                  "5, 9, 2, 6, 4, 1, 3, 7",
                  "13, 21, 16, 24, 31, 19, 68",
                  "3, 1, 4, 1, 5, 9, 2, 6",
                ];
                setArrayInput(presets[Math.floor(Math.random() * presets.length)]);
              }}
              className="w-full bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg py-2 text-sm transition-colors"
            >
              Random Preset
            </button>
          </div>

          {/* Legend */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-3">Legend</h2>
            <div className="space-y-1.5">
              {(["default", "comparing", "swapping", "sorted", "pivot", "current", "minimum"] as ElementState[]).map(s => (
                <div key={s} className="flex items-center gap-2">
                  <div className={`w-5 h-5 rounded border ${stateBg[s]} flex items-center justify-center text-xs`}>
                    <span>■</span>
                  </div>
                  <span className="text-xs text-slate-400">{stateLabel[s]}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* ========== MAIN PANEL ========== */}
        <main className="space-y-4">
          {/* Phase Badge */}
          {step && (
            <div className="flex items-center gap-3">
              <span className="px-3 py-1 bg-indigo-900/50 border border-indigo-700 rounded-full text-xs font-semibold text-indigo-300 font-mono">
                {step.phase}
              </span>
              <span className="text-xs text-slate-500">
                {currentStep + 1} / {steps.length} steps
              </span>
            </div>
          )}

          {/* ARRAY VISUALIZATION */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-slate-300">Array View — 1-Based Indexing</h2>
              {step && <span className="text-xs text-slate-500 font-mono">heap size: {step.heapSize}</span>}
            </div>

            {step ? (
              <div className="space-y-3">
                {/* Index labels */}
                <div className="flex gap-2 flex-wrap">
                  {step.array.map((el, i) => (
                    <div key={el.id} className="flex flex-col items-center gap-1">
                      <span className="text-xs text-slate-500 font-mono">{i + 1}</span>
                      <div
                        className={`w-12 h-12 rounded-lg border-2 flex items-center justify-center font-bold font-mono text-base transition-all duration-200 ${stateBg[el.state]}`}
                        style={{
                          boxShadow: el.state !== "default" ? `0 0 12px ${NODE_BORDER[el.state]}40` : "none",
                          transform: el.state === "swapping" ? "scale(1.1)" : "scale(1)",
                        }}
                      >
                        {el.value}
                      </div>
                      {/* Heap boundary indicator */}
                      {isHeapBased && i + 1 === step.heapSize && (
                        <div className="w-0.5 h-4 bg-indigo-500 self-center" title="Heap boundary" />
                      )}
                    </div>
                  ))}
                </div>
                {isHeapBased && step.heapSize > 0 && (
                  <div className="text-xs text-slate-500 font-mono">
                    ← heap (indices 1..{step.heapSize}) | sorted ({step.heapSize + 1}..{step.array.length}) →
                  </div>
                )}
              </div>
            ) : (
              <div className="text-slate-500 text-sm">Generate steps to begin visualization</div>
            )}
          </div>

          {/* PLAYBACK CONTROLS */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <div className="flex items-center gap-3 mb-4">
              <button
                onClick={() => { setCurrentStep(0); setIsPlaying(false); }}
                className="px-3 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-sm transition-colors"
                title="Reset"
              >
                ⏮
              </button>
              <button
                onClick={() => setCurrentStep(p => Math.max(0, p - 1))}
                disabled={currentStep === 0}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 rounded-lg text-sm font-semibold transition-colors"
              >
                ◀ Back
              </button>
              <button
                onClick={() => setIsPlaying(p => !p)}
                disabled={currentStep >= steps.length - 1}
                className={`px-6 py-2 rounded-lg text-sm font-bold transition-colors flex-1 ${
                  isPlaying
                    ? "bg-amber-600 hover:bg-amber-500 text-white"
                    : "bg-indigo-600 hover:bg-indigo-500 text-white"
                }`}
              >
                {isPlaying ? "⏸ Pause" : "▶ Play"}
              </button>
              <button
                onClick={() => setCurrentStep(p => Math.min(steps.length - 1, p + 1))}
                disabled={currentStep >= steps.length - 1}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 rounded-lg text-sm font-semibold transition-colors"
              >
                Next ▶
              </button>
              <button
                onClick={() => { setCurrentStep(steps.length - 1); setIsPlaying(false); }}
                className="px-3 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-sm transition-colors"
                title="Jump to end"
              >
                ⏭
              </button>
            </div>

            {/* Progress bar */}
            <div className="bg-slate-800 rounded-full h-1.5 mb-3">
              <div
                className="bg-indigo-500 h-1.5 rounded-full transition-all duration-200"
                style={{ width: steps.length > 1 ? `${(currentStep / (steps.length - 1)) * 100}%` : "0%" }}
              />
            </div>

            {/* Speed */}
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-400 whitespace-nowrap">Speed:</span>
              <input
                type="range"
                min={100} max={1500} step={100}
                value={1600 - speed}
                onChange={e => setSpeed(1600 - parseInt(e.target.value))}
                className="flex-1 accent-indigo-500"
              />
              <span className="text-xs text-slate-400 font-mono whitespace-nowrap">
                {speed < 300 ? "Fast" : speed < 800 ? "Med" : "Slow"}
              </span>
            </div>
          </div>

          {/* NARRATIVE BOX */}
          {step && (
            <div className="bg-slate-900 border border-indigo-800 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-indigo-900 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-indigo-400 text-sm">💬</span>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-indigo-400 uppercase tracking-widest mb-1">Step Narrative</h3>
                  <p className="text-sm text-slate-200 leading-relaxed">{step.narrative}</p>
                </div>
              </div>
            </div>
          )}

          {/* TREE + PSEUDOCODE ROW */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Tree Visualization */}
            {isHeapBased && (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-semibold text-slate-300">Binary Tree View</h2>
                  <button
                    onClick={() => setShowTree(t => !t)}
                    className="text-xs text-slate-500 hover:text-slate-300"
                  >
                    {showTree ? "Hide" : "Show"}
                  </button>
                </div>
                {showTree && step && (
                  <div className="bg-slate-950 rounded-lg p-2">
                    <TreeVisualization elements={step.array} heapSize={step.heapSize} />
                  </div>
                )}
                <div className="mt-2 text-xs text-slate-500 font-mono">
                  left(i)=2i · right(i)=2i+1 · parent(i)=⌊i/2⌋ · root at index 1
                </div>
              </div>
            )}

            {/* Pseudocode */}
            <div className={`bg-slate-900 border border-slate-800 rounded-xl p-4 ${!isHeapBased ? "col-span-full lg:col-span-2" : ""}`}>
              <h2 className="text-sm font-semibold text-slate-300 mb-3">{pseudo.title} — Pseudocode</h2>
              <div className="font-mono text-xs space-y-1">
                {pseudo.lines.map((line, i) => (
                  <div
                    key={i}
                    className={`px-3 py-1.5 rounded transition-all ${
                      step && step.activeLine === i
                        ? "bg-indigo-600/30 border border-indigo-500 text-indigo-200"
                        : "text-slate-400"
                    }`}
                  >
                    <span className="text-slate-600 mr-3 select-none">{(i + 1).toString().padStart(2)}</span>
                    <span style={{ whiteSpace: "pre" }}>{line}</span>
                    {step && step.activeLine === i && (
                      <span className="ml-2 text-indigo-400">◀</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </main>

        {/* ========== RIGHT SIDEBAR — COMPLEXITY DASHBOARD ========== */}
        <aside className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-4">Complexity Dashboard</h2>

            <div className="space-y-3">
              {[
                { label: "Time", value: complexity.time, color: "text-cyan-400" },
                { label: "Space", value: complexity.space, color: "text-violet-400" },
                { label: "Best Case", value: complexity.best, color: "text-green-400" },
                { label: "Worst Case", value: complexity.worst, color: "text-red-400" },
                { label: "Average", value: complexity.avg, color: "text-amber-400" },
              ].map(item => (
                <div key={item.label} className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">{item.label}</span>
                  <span className={`text-sm font-bold font-mono ${item.color}`}>{item.value}</span>
                </div>
              ))}
            </div>

            {complexity.recurrence && (
              <div className="mt-4 p-3 bg-slate-950 rounded-lg border border-slate-700">
                <div className="text-xs text-slate-500 mb-1">Recurrence / Derivation</div>
                <div className="text-xs font-mono text-indigo-300 leading-relaxed">{complexity.recurrence}</div>
              </div>
            )}
          </div>

          {/* Details */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-3">Key Insights</h2>
            <ul className="space-y-2">
              {complexity.details.map((d, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-indigo-500 mt-0.5 flex-shrink-0">▸</span>
                  <span className="text-xs text-slate-300 leading-relaxed">{d}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Math Panel for SELECT */}
          {algorithm === "select" && (
            <div className="bg-slate-900 border border-violet-800 rounded-xl p-4">
              <h2 className="text-xs font-semibold text-violet-400 uppercase tracking-widest mb-3">Geometric Series Proof</h2>
              <div className="space-y-2 font-mono text-xs text-slate-300">
                <div className="text-slate-400">T(n) = T(n/2) + n</div>
                <div className="pl-4 border-l border-slate-700 space-y-1">
                  <div>= n + n/2 + n/4 + ···</div>
                  <div>= n · Σ(1/2)ⁱ  (i=0→∞)</div>
                  <div>= n · 1/(1-½)</div>
                  <div className="text-green-400 font-bold">= n · 2 = 2n = O(n)</div>
                </div>
                <div className="mt-2 text-slate-400">
                  Σ cⁱ = 1/(1-c) for |c| &lt; 1
                </div>
              </div>
            </div>
          )}

          {/* Math Panel for BuildHeap */}
          {(algorithm === "buildheap" || algorithm === "heapsort") && (
            <div className="bg-slate-900 border border-cyan-800 rounded-xl p-4">
              <h2 className="text-xs font-semibold text-cyan-400 uppercase tracking-widest mb-3">BuildHeap O(n) Proof</h2>
              <div className="space-y-2 font-mono text-xs text-slate-300">
                <div className="text-slate-400">T(n) = Σⱼ j·2^(h-j)</div>
                <div className="pl-4 border-l border-slate-700 space-y-1">
                  <div>= 2ʰ · Σⱼ j/2ʲ</div>
                  <div>Σ j·xʲ = x/(1-x)²</div>
                  <div>at x=½: Σ j/2ʲ = 2</div>
                  <div>T(n) ≤ 2ʰ · 2 = 2^(h+1)</div>
                  <div className="text-green-400 font-bold">≤ n+1 = O(n) ✓</div>
                </div>
                <div className="mt-2 text-slate-400">87.5% nodes in bottom 3 levels!</div>
              </div>
            </div>
          )}

          {/* Comparison Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-3">Sort Comparison</h2>
            <table className="w-full text-xs">
              <thead>
                <tr className="text-slate-500 border-b border-slate-800">
                  <th className="text-left pb-2">Sort</th>
                  <th className="text-right pb-2">Avg</th>
                </tr>
              </thead>
              <tbody className="space-y-1">
                {[
                  { name: "Heap Sort", val: "n log n", color: "text-cyan-400" },
                  { name: "Merge Sort", val: "n log n", color: "text-cyan-400" },
                  { name: "Quick Sort", val: "n log n", color: "text-cyan-400" },
                  { name: "Bubble", val: "n²", color: "text-red-400" },
                  { name: "Insertion", val: "n²", color: "text-red-400" },
                  { name: "Selection", val: "n²", color: "text-red-400" },
                ].map(row => (
                  <tr key={row.name} className="border-b border-slate-800/50">
                    <td className="py-1.5 text-slate-300">{row.name}</td>
                    <td className={`py-1.5 text-right font-mono font-bold ${row.color}`}>{row.val}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </aside>
      </div>
    </div>
  );
}
