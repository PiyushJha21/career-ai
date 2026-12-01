'use client';

import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Network,
  Search,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Maximize2,
  Minimize2,
  Focus,
  ExternalLink,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ArrowRight,
  GitBranch,
  Layers,
  HelpCircle,
  Compass,
  Zap,
  TrendingUp,
  X,
  Target,
  Sliders,
  ChevronRight,
  ShieldCheck,
  Star,
} from 'lucide-react';

export interface GraphNode {
  id: string;
  name: string;
  category: string;
  difficulty: string;
  description: string;
  isUserSkill?: boolean;
  proficiency?: number;
  confidence?: number;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  relationship: string;
  strength: number;
}

interface KnowledgeGraphViewerProps {
  nodes: GraphNode[];
  edges: GraphEdge[];
  height?: string;
}

// Curated learning resources mapping for all ontology skills
const SKILL_RESOURCES: Record<
  string,
  Array<{ title: string; type: 'Documentation' | 'Course' | 'Tutorial' | 'Practice'; url: string }>
> = {
  JavaScript: [
    { title: 'MDN Web Docs: JavaScript Guide', type: 'Documentation', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript' },
    { title: 'javascript.info: The Modern JavaScript Tutorial', type: 'Tutorial', url: 'https://javascript.info/' },
  ],
  TypeScript: [
    { title: 'TypeScript Official Handbook', type: 'Documentation', url: 'https://www.typescriptlang.org/docs/handbook/intro.html' },
    { title: 'ExecuteProgram: TypeScript Course', type: 'Course', url: 'https://www.executeprogram.com/courses/typescript' },
  ],
  Python: [
    { title: 'Python.org Official Documentation', type: 'Documentation', url: 'https://docs.python.org/3/' },
    { title: 'Real Python Tutorials & Pathways', type: 'Tutorial', url: 'https://realpython.com/' },
  ],
  Java: [
    { title: 'Oracle Java Documentation', type: 'Documentation', url: 'https://docs.oracle.com/en/java/' },
    { title: 'Baeldung: Java Guides & Best Practices', type: 'Tutorial', url: 'https://www.baeldung.com/' },
  ],
  'C++': [
    { title: 'cppreference.com Reference Manual', type: 'Documentation', url: 'https://en.cppreference.com/w/' },
    { title: 'LearnCpp.com Comprehensive Tutorial', type: 'Tutorial', url: 'https://www.learncpp.com/' },
  ],
  Go: [
    { title: 'A Tour of Go (Official Interactive)', type: 'Tutorial', url: 'https://go.dev/tour/' },
    { title: 'Go by Example Reference', type: 'Documentation', url: 'https://gobyexample.com/' },
  ],
  React: [
    { title: 'React.dev Official Documentation', type: 'Documentation', url: 'https://react.dev/' },
    { title: 'Epic React Fundamentals', type: 'Course', url: 'https://epicreact.dev/' },
  ],
  'Next.js': [
    { title: 'Next.js App Router Documentation', type: 'Documentation', url: 'https://nextjs.org/docs' },
    { title: 'Next.js Interactive Learn Course', type: 'Course', url: 'https://nextjs.org/learn' },
  ],
  'Vue.js': [
    { title: 'Vue.js Official Guide & API', type: 'Documentation', url: 'https://vuejs.org/guide/introduction.html' },
    { title: 'Vue Mastery Tutorial Series', type: 'Tutorial', url: 'https://www.vuemastery.com/' },
  ],
  'Tailwind CSS': [
    { title: 'Tailwind CSS Core Documentation', type: 'Documentation', url: 'https://tailwindcss.com/docs' },
    { title: 'Tailwind UI Component Recipes', type: 'Tutorial', url: 'https://tailwindui.com/' },
  ],
  'HTML & CSS': [
    { title: 'MDN Web Docs: HTML & CSS Core', type: 'Documentation', url: 'https://developer.mozilla.org/en-US/docs/Learn' },
    { title: 'web.dev Learn Responsive Design', type: 'Tutorial', url: 'https://web.dev/learn/css/' },
  ],
  'Node.js': [
    { title: 'Node.js Official Documentation', type: 'Documentation', url: 'https://nodejs.org/en/docs/' },
    { title: 'Node.js Design Patterns Guide', type: 'Tutorial', url: 'https://www.nodejsdesignpatterns.com/' },
  ],
  'Express.js': [
    { title: 'Express.js Framework Guide & API', type: 'Documentation', url: 'https://expressjs.com/' },
    { title: 'Building RESTful APIs with Express', type: 'Tutorial', url: 'https://developer.mozilla.org/en-US/docs/Learn/Server-side/Express_Nodejs' },
  ],
  FastAPI: [
    { title: 'FastAPI Interactive Documentation', type: 'Documentation', url: 'https://fastapi.tiangolo.com/' },
    { title: 'TestDriven.io FastAPI Microservices', type: 'Tutorial', url: 'https://testdriven.io/courses/fastapi-celery/' },
  ],
  Django: [
    { title: 'Django Official Documentation', type: 'Documentation', url: 'https://docs.djangoproject.com/' },
    { title: 'Django for Beginners (William Vincent)', type: 'Course', url: 'https://djangoforbeginners.com/' },
  ],
  'Spring Boot': [
    { title: 'Spring Boot Reference Guide', type: 'Documentation', url: 'https://spring.io/projects/spring-boot' },
    { title: 'Building REST Services with Spring', type: 'Tutorial', url: 'https://spring.io/guides/gs/rest-service/' },
  ],
  'REST API': [
    { title: 'RESTful API Design Best Practices', type: 'Documentation', url: 'https://restfulapi.net/' },
    { title: 'HTTP Status Codes & API Architecture', type: 'Tutorial', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP' },
  ],
  GraphQL: [
    { title: 'GraphQL Official Introduction & Spec', type: 'Documentation', url: 'https://graphql.org/learn/' },
    { title: 'How to GraphQL Fullstack Tutorial', type: 'Tutorial', url: 'https://www.howtographql.com/' },
  ],
  SQL: [
    { title: 'SQLBolt: Interactive SQL Lessons', type: 'Practice', url: 'https://sqlbolt.com/' },
    { title: 'Use The Index, Luke: SQL Indexing', type: 'Documentation', url: 'https://use-the-index-luke.com/' },
  ],
  PostgreSQL: [
    { title: 'PostgreSQL Official Documentation', type: 'Documentation', url: 'https://www.postgresql.org/docs/' },
    { title: 'Postgres Tutorial for Developers', type: 'Tutorial', url: 'https://www.postgresqltutorial.com/' },
  ],
  MySQL: [
    { title: 'MySQL 8.0 Reference Manual', type: 'Documentation', url: 'https://dev.mysql.com/doc/refman/8.0/en/' },
    { title: 'MySQL High Availability Best Practices', type: 'Tutorial', url: 'https://www.mysqltutorial.org/' },
  ],
  MongoDB: [
    { title: 'MongoDB University Free Courses', type: 'Course', url: 'https://learn.mongodb.com/' },
    { title: 'MongoDB Manual & Aggregation Pipeline', type: 'Documentation', url: 'https://www.mongodb.com/docs/manual/' },
  ],
  Redis: [
    { title: 'Redis University & Command Reference', type: 'Documentation', url: 'https://redis.io/docs/' },
    { title: 'Redis Caching & Pub/Sub Patterns', type: 'Tutorial', url: 'https://redis.com/redis-enterprise/data-structures/' },
  ],
  Docker: [
    { title: 'Docker Official Getting Started Guide', type: 'Documentation', url: 'https://docs.docker.com/get-started/' },
    { title: 'Play with Docker Interactive Labs', type: 'Practice', url: 'https://labs.play-with-docker.com/' },
  ],
  Kubernetes: [
    { title: 'Kubernetes Official Documentation', type: 'Documentation', url: 'https://kubernetes.io/docs/home/' },
    { title: 'Kubernetes the Hard Way (Kelsey Hightower)', type: 'Tutorial', url: 'https://github.com/kelseyhightower/kubernetes-the-hard-way' },
  ],
  AWS: [
    { title: 'AWS Cloud Practitioner & Architecture Docs', type: 'Documentation', url: 'https://aws.amazon.com/architecture/' },
    { title: 'AWS Free Skill Builder Training', type: 'Course', url: 'https://skillbuilder.aws/' },
  ],
  'CI/CD': [
    { title: 'GitHub Actions Continuous Integration Guide', type: 'Documentation', url: 'https://docs.github.com/en/actions' },
    { title: 'GitLab CI/CD Pipelines Overview', type: 'Tutorial', url: 'https://docs.gitlab.com/ee/ci/' },
  ],
  Linux: [
    { title: 'Linux Journey: CLI & Kernel Basics', type: 'Tutorial', url: 'https://linuxjourney.com/' },
    { title: 'ArchWiki Systems & Administration Guide', type: 'Documentation', url: 'https://wiki.archlinux.org/' },
  ],
  Git: [
    { title: 'Pro Git Book by Scott Chacon (Free)', type: 'Documentation', url: 'https://git-scm.com/book/en/v2' },
    { title: 'Learn Git Branching (Interactive Visualizer)', type: 'Practice', url: 'https://learngitbranching.js.org/' },
  ],
  Kafka: [
    { title: 'Apache Kafka Official Documentation', type: 'Documentation', url: 'https://kafka.apache.org/documentation/' },
    { title: 'Confluent Kafka Fundamentals Course', type: 'Course', url: 'https://developer.confluent.io/courses/' },
  ],
  'Machine Learning': [
    { title: 'Coursera Machine Learning Specialization', type: 'Course', url: 'https://www.coursera.org/specializations/machine-learning-introduction' },
    { title: 'Scikit-Learn User Guide & Recipes', type: 'Documentation', url: 'https://scikit-learn.org/stable/user_guide.html' },
  ],
  'Deep Learning': [
    { title: 'DeepLearning.AI Deep Learning Specialization', type: 'Course', url: 'https://www.deeplearning.ai/courses/deep-learning-specialization/' },
    { title: 'MIT 6.S191: Introduction to Deep Learning', type: 'Tutorial', url: 'http://introtodeeplearning.com/' },
  ],
  PyTorch: [
    { title: 'PyTorch Official Tutorials & Deep Learning', type: 'Documentation', url: 'https://pytorch.org/tutorials/' },
    { title: 'Fast.ai Practical Deep Learning for Coders', type: 'Course', url: 'https://course.fast.ai/' },
  ],
  TensorFlow: [
    { title: 'TensorFlow 2.0 Official Tutorials', type: 'Documentation', url: 'https://www.tensorflow.org/tutorials' },
    { title: 'Keras Deep Learning for Humans', type: 'Documentation', url: 'https://keras.io/' },
  ],
  Pandas: [
    { title: 'Pandas User Guide & 10 Minutes to pandas', type: 'Documentation', url: 'https://pandas.pydata.org/docs/user_guide/10min.html' },
    { title: 'Kaggle Pandas Interactive Course', type: 'Practice', url: 'https://www.kaggle.com/learn/pandas' },
  ],
  NumPy: [
    { title: 'NumPy Quickstart & Array Programming', type: 'Documentation', url: 'https://numpy.org/doc/stable/user/quickstart.html' },
    { title: '100 NumPy Exercises (with Solutions)', type: 'Practice', url: 'https://github.com/rougier/numpy-100' },
  ],
  'Natural Language Processing': [
    { title: 'Hugging Face NLP Course (Transformers)', type: 'Course', url: 'https://huggingface.co/learn/nlp-course' },
    { title: 'Stanford CS224N: NLP with Deep Learning', type: 'Tutorial', url: 'https://web.stanford.edu/class/cs224n/' },
  ],
  'Data Visualization': [
    { title: 'D3.js Graph Gallery & Examples', type: 'Documentation', url: 'https://d3-graph-gallery.com/' },
    { title: 'Storytelling with Data (Cole Knaflic)', type: 'Tutorial', url: 'https://www.storytellingwithdata.com/' },
  ],
  'Data Structures & Algorithms': [
    { title: 'NeetCode 150 & Roadmap Solutions', type: 'Practice', url: 'https://neetcode.io/roadmap' },
    { title: 'Algorithms by Robert Sedgewick (Princeton)', type: 'Course', url: 'https://algs4.cs.princeton.edu/home/' },
  ],
  'System Design': [
    { title: 'System Design Primer by Donne Martin', type: 'Documentation', url: 'https://github.com/donnemartin/system-design-primer' },
    { title: 'ByteByteGo System Design Newsletter & Guide', type: 'Tutorial', url: 'https://bytebytego.com/' },
  ],
  Microservices: [
    { title: 'Microservices.io Architecture Patterns (Chris Richardson)', type: 'Documentation', url: 'https://microservices.io/' },
    { title: 'Building Microservices by Sam Newman', type: 'Tutorial', url: 'https://samnewman.io/books/building_microservices/' },
  ],
  'Authentication & Security': [
    { title: 'OWASP Top 10 Web Application Security Risks', type: 'Documentation', url: 'https://owasp.org/www-project-top-ten/' },
    { title: 'Auth0 JWT & OAuth 2.0 Architectural Handbook', type: 'Tutorial', url: 'https://auth0.com/resources/ebooks/jwt-handbook' },
  ],
  'Testing & QA': [
    { title: 'Martin Fowler: The Practical Test Pyramid', type: 'Documentation', url: 'https://martinfowler.com/articles/practical-test-pyramid.html' },
    { title: 'Testing JavaScript with Kent C. Dodds', type: 'Course', url: 'https://testingjavascript.com/' },
  ],
};

// Logical cluster layout for all ontology categories (spacious virtual canvas to prevent overlap)
const CATEGORY_LAYOUT: Record<string, { cx: number; cy: number; color: string; label: string }> = {
  'AI/ML': { cx: 340, cy: 260, color: '#ec4899', label: 'AI & Data Science' },
  'Programming Language': { cx: 340, cy: 820, color: '#3b82f6', label: 'Programming Languages' },
  Concept: { cx: 920, cy: 220, color: '#a855f7', label: 'Core CS & Architecture' },
  Framework: { cx: 920, cy: 620, color: '#06b6d4', label: 'Frameworks & Libraries' },
  Database: { cx: 920, cy: 1020, color: '#f59e0b', label: 'Databases & Storage' },
  Tool: { cx: 1500, cy: 360, color: '#64748b', label: 'Developer Tools' },
  'Cloud/DevOps': { cx: 1500, cy: 860, color: '#8b5cf6', label: 'Cloud & DevOps' },
};

export default function KnowledgeGraphViewer({
  nodes,
  edges,
  height = '720px',
}: KnowledgeGraphViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  // States
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'acquired' | 'missing'>('all');
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [hoveredNode, setHoveredNode] = useState<{ node: GraphNode; x: number; y: number } | null>(null);

  // Focus and Highlight modes
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [showPrereqPathOnly, setShowPrereqPathOnly] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // View transformations
  const [zoom, setZoom] = useState(0.95);
  const [pan, setPan] = useState({ x: 30, y: 10 });
  const [isDraggingCanvas, setIsDraggingCanvas] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  // Node Dragging State
  const [draggingNodeName, setDraggingNodeName] = useState<string | null>(null);
  const [customNodePositions, setCustomNodePositions] = useState<Map<string, { x: number; y: number }>>(
    new Map()
  );

  // Search auto-complete suggestions visibility
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);

  // Calculate distinct categories from dataset
  const categories = useMemo(() => {
    const cats = new Set(nodes.map((n) => n.category));
    return ['all', ...Array.from(cats)];
  }, [nodes]);

  // Deterministic force-directed + label-collision relaxation layout
  const baseNodePositions = useMemo(() => {
    const positions = new Map<string, { x: number; y: number }>();
    const countsPerCategory: Record<string, number> = {};
    const orderedNodes = [...nodes].sort((a, b) => a.name.localeCompare(b.name));

    // 1. Seed initial positions in a spacious golden-angle spiral per category cluster
    orderedNodes.forEach((node) => {
      const cat = node.category || 'Concept';
      const cluster = CATEGORY_LAYOUT[cat] || { cx: 920, cy: 620 };
      countsPerCategory[cat] = (countsPerCategory[cat] || 0) + 1;

      const index = countsPerCategory[cat];
      const angle = (index * 137.5 * Math.PI) / 180;
      const radius = 65 + Math.sqrt(index) * 56;

      positions.set(node.name, {
        x: cluster.cx + Math.cos(angle) * radius,
        y: cluster.cy + Math.sin(angle) * radius,
      });
    });

    // 2. Iterative collision relaxation + gentle edge attraction + cluster gravity
    const minDx = 112;
    const minDy = 74;
    for (let iter = 0; iter < 45; iter++) {
      // Node-node elliptical repulsion to prevent overlapping circles and labels
      for (let i = 0; i < orderedNodes.length; i++) {
        const a = orderedNodes[i];
        const posA = positions.get(a.name)!;
        for (let j = i + 1; j < orderedNodes.length; j++) {
          const b = orderedNodes[j];
          const posB = positions.get(b.name)!;

          let dx = posB.x - posA.x;
          let dy = posB.y - posA.y;
          if (dx === 0 && dy === 0) {
            dx = 1;
            dy = 0.5;
          }

          const normX = dx / minDx;
          const normY = dy / minDy;
          const distSq = normX * normX + normY * normY;
          if (distSq < 1) {
            const dist = Math.sqrt(distSq) || 0.01;
            const push = (1 - dist) * 0.45;
            const pushX = (normX / dist) * minDx * push;
            const pushY = (normY / dist) * minDy * push;
            posA.x -= pushX;
            posA.y -= pushY;
            posB.x += pushX;
            posB.y += pushY;
          }
        }
      }

      // Edge attraction (keeps connected prerequisite pairs closer within reason)
      for (const edge of edges) {
        const src = positions.get(edge.source);
        const tgt = positions.get(edge.target);
        if (!src || !tgt) continue;
        const dx = tgt.x - src.x;
        const dy = tgt.y - src.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist > 180) {
          const pull = (dist - 180) * 0.015;
          const px = (dx / dist) * pull;
          const py = (dy / dist) * pull;
          src.x += px;
          src.y += py;
          tgt.x -= px;
          tgt.y -= py;
        }
      }

      // Gentle category cluster gravity
      for (const node of orderedNodes) {
        const cat = node.category || 'Concept';
        const cluster = CATEGORY_LAYOUT[cat] || { cx: 920, cy: 620 };
        const pos = positions.get(node.name)!;
        pos.x += (cluster.cx - pos.x) * 0.03;
        pos.y += (cluster.cy - pos.y) * 0.03;
      }
    }

    return positions;
  }, [nodes, edges]);

  // Combined node positions (custom dragged overrides + base)
  const getNodePosition = useCallback(
    (nodeName: string) => {
      if (customNodePositions.has(nodeName)) {
        return customNodePositions.get(nodeName)!;
      }
      return baseNodePositions.get(nodeName) || { x: 700, y: 450 };
    },
    [customNodePositions, baseNodePositions]
  );

  // Compute upstream transitive prerequisite chains for any node
  const getUpstreamPrerequisites = useCallback(
    (targetName: string): Set<string> => {
      const result = new Set<string>();
      const queue = [targetName];

      while (queue.length > 0) {
        const curr = queue.shift()!;
        edges
          .filter((e) => e.target === curr && e.relationship === 'prerequisite')
          .forEach((e) => {
            if (!result.has(e.source)) {
              result.add(e.source);
              queue.push(e.source);
            }
          });
      }
      return result;
    },
    [edges]
  );

  // Selected node relational neighborhood
  const neighborhood = useMemo(() => {
    if (!selectedNode) return null;

    const directPrereqs = edges
      .filter((e) => e.target === selectedNode.name && e.relationship === 'prerequisite')
      .map((e) => e.source);

    const fullPrereqs = Array.from(getUpstreamPrerequisites(selectedNode.name));

    const directDependents = edges
      .filter((e) => e.source === selectedNode.name && e.relationship === 'prerequisite')
      .map((e) => e.target);

    const frameworks = edges
      .filter((e) => e.source === selectedNode.name && e.relationship === 'framework_of')
      .map((e) => e.target);

    const related = edges
      .filter(
        (e) =>
          (e.source === selectedNode.name || e.target === selectedNode.name) &&
          e.relationship !== 'prerequisite' &&
          e.relationship !== 'framework_of'
      )
      .map((e) => (e.source === selectedNode.name ? e.target : e.source));

    const highlightedNodeSet = new Set<string>([
      selectedNode.name,
      ...(showPrereqPathOnly ? fullPrereqs : [...directPrereqs, ...directDependents, ...frameworks, ...related]),
    ]);

    return {
      directPrereqs,
      fullPrereqs,
      directDependents,
      frameworks,
      related,
      highlightedNodeSet,
    };
  }, [selectedNode, edges, showPrereqPathOnly, getUpstreamPrerequisites]);

  // Filtered nodes list
  const filteredNodes = useMemo(() => {
    return nodes.filter((n) => {
      // If focus mode is on and a node is selected, only show neighborhood
      if (isFocusMode && selectedNode && neighborhood) {
        if (!neighborhood.highlightedNodeSet.has(n.name)) return false;
      }

      const matchSearch = n.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchCat = selectedCategory === 'all' || n.category === selectedCategory;
      const matchStatus =
        statusFilter === 'all'
          ? true
          : statusFilter === 'acquired'
          ? !!n.isUserSkill
          : !n.isUserSkill;

      return matchSearch && matchCat && matchStatus;
    });
  }, [nodes, searchTerm, selectedCategory, statusFilter, isFocusMode, selectedNode, neighborhood]);

  const filteredNodeNames = useMemo(
    () => new Set(filteredNodes.map((n) => n.name)),
    [filteredNodes]
  );

  // Filter visible edges
  const visibleEdges = useMemo(() => {
    return edges.filter(
      (e) => filteredNodeNames.has(e.source) && filteredNodeNames.has(e.target)
    );
  }, [edges, filteredNodeNames]);

  // Center & Fit View to Visible Nodes
  const fitGraphToScreen = useCallback(() => {
    if (filteredNodes.length === 0) return;

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    filteredNodes.forEach((n) => {
      const pos = getNodePosition(n.name);
      if (pos.x < minX) minX = pos.x;
      if (pos.x > maxX) maxX = pos.x;
      if (pos.y < minY) minY = pos.y;
      if (pos.y > maxY) maxY = pos.y;
    });

    // Add padding
    minX -= 90;
    maxX += 90;
    minY -= 80;
    maxY += 80;

    const width = maxX - minX;
    const height = maxY - minY;

    const containerWidth = containerRef.current?.clientWidth || 1000;
    const containerHeight = containerRef.current?.clientHeight || 650;

    const scaleX = containerWidth / width;
    const scaleY = containerHeight / height;
    const newZoom = Math.min(1.4, Math.max(0.35, Math.min(scaleX, scaleY)));

    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;

    setZoom(newZoom);
    setPan({
      x: containerWidth / 2 - centerX * newZoom,
      y: containerHeight / 2 - centerY * newZoom,
    });
  }, [filteredNodes, getNodePosition]);

  // Auto-fit graph to viewport on initial load
  useEffect(() => {
    if (nodes.length > 0) {
      const timer = setTimeout(() => {
        fitGraphToScreen();
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [nodes.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // Focus specifically on a chosen node with smooth pan
  const focusOnNode = useCallback(
    (node: GraphNode) => {
      setSelectedNode(node);
      const pos = getNodePosition(node.name);
      const containerWidth = containerRef.current?.clientWidth || 1000;
      const containerHeight = containerRef.current?.clientHeight || 650;

      setZoom(1.2);
      setPan({
        x: containerWidth / 2 - pos.x * 1.2,
        y: containerHeight / 2 - pos.y * 1.2,
      });
    },
    [getNodePosition]
  );

  // Mouse Wheel Zoom
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.08 : 0.92;
    setZoom((prev) => Math.min(2.8, Math.max(0.35, prev * zoomFactor)));
  };

  // Canvas Drag / Pan Handlers
  const handleCanvasMouseDown = (e: React.MouseEvent) => {
    if (draggingNodeName) return;
    setIsDraggingCanvas(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (draggingNodeName) {
      // Dragging a specific node
      const svgRect = svgRef.current?.getBoundingClientRect();
      if (svgRect) {
        const mouseSvgX = (e.clientX - svgRect.left - pan.x) / zoom;
        const mouseSvgY = (e.clientY - svgRect.top - pan.y) / zoom;
        setCustomNodePositions((prev) => {
          const next = new Map(prev);
          next.set(draggingNodeName, { x: mouseSvgX, y: mouseSvgY });
          return next;
        });
      }
      return;
    }

    if (isDraggingCanvas) {
      setPan({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
    }
  };

  const handleMouseUp = () => {
    setIsDraggingCanvas(false);
    setDraggingNodeName(null);
  };

  // Node Mouse Down for node dragging
  const handleNodeMouseDown = (e: React.MouseEvent, nodeName: string) => {
    e.stopPropagation();
    setDraggingNodeName(nodeName);
  };

  // Reset entire graph view & layout
  const handleResetLayout = () => {
    setCustomNodePositions(new Map());
    setSearchTerm('');
    setSelectedCategory('all');
    setStatusFilter('all');
    setSelectedNode(null);
    setIsFocusMode(false);
    setShowPrereqPathOnly(false);
    setZoom(0.95);
    setPan({ x: 30, y: 10 });
  };

  // Keybindings (Esc to close details or exit fullscreen)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedNode) setSelectedNode(null);
        if (isFullscreen) setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedNode, isFullscreen]);

  // Color mapper helper
  const getNodeColor = (cat: string, isUser?: boolean) => {
    if (isUser) return '#10b981'; // Emerald for acquired
    return CATEGORY_LAYOUT[cat]?.color || '#818cf8';
  };

  // Search matching suggestions
  const searchSuggestions = useMemo(() => {
    if (!searchTerm.trim()) return [];
    return nodes
      .filter((n) => n.name.toLowerCase().includes(searchTerm.toLowerCase()))
      .slice(0, 6);
  }, [nodes, searchTerm]);

  return (
    <div
      ref={containerRef}
      className={`relative w-full rounded-2xl overflow-hidden glass-panel border border-border flex flex-col transition-all duration-300 ${
        isFullscreen
          ? 'fixed inset-0 z-50 w-screen h-screen rounded-none bg-background'
          : 'shadow-xl'
      }`}
      style={{ height: isFullscreen ? '100vh' : height }}
    >
      {/* ==================== CONTROL TOOLBAR ==================== */}
      <div className="p-3.5 border-b border-border bg-card/95 backdrop-blur-xl flex flex-wrap items-center justify-between gap-3 z-30 shrink-0">
        {/* Left: Search & Status Filters */}
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[280px]">
          {/* Search Box */}
          <div className="relative flex-1 max-w-xs">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search 40+ skills (e.g. Docker, React)..."
              value={searchTerm}
              onFocus={() => setShowSearchDropdown(true)}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setShowSearchDropdown(true);
              }}
              className="w-full pl-8 pr-7 py-1.5 bg-muted/60 dark:bg-slate-900/80 border border-border rounded-xl text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30 transition-all"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground text-xs"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {/* Auto-complete Dropdown */}
            {showSearchDropdown && searchSuggestions.length > 0 && (
              <div className="absolute left-0 top-full mt-1.5 w-full bg-card/98 border border-border rounded-xl shadow-2xl overflow-hidden z-50 divide-y divide-border">
                {searchSuggestions.map((s) => (
                  <button
                    key={s.name}
                    onClick={() => {
                      focusOnNode(s);
                      setShowSearchDropdown(false);
                      setSearchTerm(s.name);
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-muted/80 flex items-center justify-between text-xs transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: getNodeColor(s.category, s.isUserSkill) }}
                      />
                      <span className="font-semibold text-foreground">{s.name}</span>
                      <span className="text-[10px] text-muted-foreground">{s.category}</span>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        s.isUserSkill
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {s.isUserSkill ? 'Acquired' : 'Missing'}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Status Filter Toggle Pills */}
          <div className="flex rounded-xl bg-muted/70 p-0.5 border border-border text-xs font-semibold">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1 rounded-lg transition-all ${
                statusFilter === 'all'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              All ({nodes.length})
            </button>
            <button
              onClick={() => setStatusFilter('acquired')}
              className={`px-3 py-1 rounded-lg transition-all flex items-center gap-1 ${
                statusFilter === 'acquired'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400'
              }`}
            >
              <CheckCircle2 className="w-3 h-3" />
              <span>Acquired ({nodes.filter((n) => n.isUserSkill).length})</span>
            </button>
            <button
              onClick={() => setStatusFilter('missing')}
              className={`px-3 py-1 rounded-lg transition-all ${
                statusFilter === 'missing'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400'
              }`}
            >
              Missing ({nodes.filter((n) => !n.isUserSkill).length})
            </button>
          </div>
        </div>

        {/* Right: Category Selector, View Toggles & Zoom Controls */}
        <div className="flex items-center gap-2">
          {/* Category Dropdown */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-muted/70 dark:bg-slate-900/80 border border-border rounded-xl px-3 py-1.5 text-xs text-foreground font-semibold focus:outline-none focus:border-indigo-500 cursor-pointer"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c === 'all' ? 'All Categories' : c}
              </option>
            ))}
          </select>

          {/* Focus Mode Toggle */}
          <button
            onClick={() => setIsFocusMode(!isFocusMode)}
            disabled={!selectedNode}
            className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-all ${
              isFocusMode
                ? 'bg-indigo-600 text-white border-indigo-500 shadow-md shadow-indigo-600/30'
                : selectedNode
                ? 'bg-card hover:bg-muted text-foreground border-border'
                : 'bg-muted/30 text-muted-foreground border-transparent opacity-50 cursor-not-allowed'
            }`}
            title="Isolate selected skill dependency sub-graph"
          >
            <Focus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Focus Network</span>
          </button>

          {/* Upstream Prerequisite Pathway Highlight */}
          <button
            onClick={() => setShowPrereqPathOnly(!showPrereqPathOnly)}
            disabled={!selectedNode}
            className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-all ${
              showPrereqPathOnly
                ? 'bg-purple-600 text-white border-purple-500 shadow-md shadow-purple-600/30'
                : selectedNode
                ? 'bg-card hover:bg-muted text-foreground border-border'
                : 'bg-muted/30 text-muted-foreground border-transparent opacity-50 cursor-not-allowed'
            }`}
            title="Highlight entire prerequisite learning pathway to target"
          >
            <GitBranch className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Prereq Path</span>
          </button>

          {/* Zoom & Screen Controls */}
          <div className="flex items-center rounded-xl bg-muted/70 border border-border p-0.5 text-muted-foreground">
            <button
              onClick={() => setZoom((z) => Math.min(2.8, z + 0.15))}
              className="p-1.5 hover:bg-card hover:text-foreground rounded-lg transition-colors"
              title="Zoom In (+)"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setZoom((z) => Math.max(0.35, z - 0.15))}
              className="p-1.5 hover:bg-card hover:text-foreground rounded-lg transition-colors"
              title="Zoom Out (-)"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={fitGraphToScreen}
              className="p-1.5 hover:bg-card hover:text-foreground rounded-lg transition-colors"
              title="Fit Graph to Screen"
            >
              <Target className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleResetLayout}
              className="p-1.5 hover:bg-card hover:text-foreground rounded-lg transition-colors"
              title="Reset View & Layout"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="p-1.5 hover:bg-card hover:text-foreground rounded-lg transition-colors"
              title={isFullscreen ? 'Exit Full Screen' : 'Full Screen View'}
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>

      {/* ==================== SVG GRAPH CANVAS ==================== */}
      <div className="relative flex-1 w-full h-full overflow-hidden select-none bg-[#090d16] dark:bg-[#070a12]">
        {/* Grid Background Pattern */}
        <div
          className="absolute inset-0 opacity-[0.15] dark:opacity-[0.25] pointer-events-none"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, #6366f1 1px, transparent 0)`,
            backgroundSize: '24px 24px',
          }}
        />

        <svg
          ref={svgRef}
          className="w-full h-full cursor-grab active:cursor-grabbing"
          onWheel={handleWheel}
          onMouseDown={handleCanvasMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          <defs>
            {/* Standard Directed Edge Arrow */}
            <marker
              id="graph-arrow-default"
              viewBox="0 0 10 10"
              refX="18"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#64748b" />
            </marker>

            {/* Prerequisite Highlighted Arrow */}
            <marker
              id="graph-arrow-prereq"
              viewBox="0 0 10 10"
              refX="20"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#818cf8" />
            </marker>

            {/* Active Path Arrow */}
            <marker
              id="graph-arrow-active"
              viewBox="0 0 10 10"
              refX="20"
              refY="5"
              markerWidth="8"
              markerHeight="8"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#06b6d4" />
            </marker>

            {/* Node Drop Shadows & Glow Filters */}
            <filter id="node-glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
            {/* Cluster Region Enclosure Circles / Labels */}
            {Object.entries(CATEGORY_LAYOUT).map(([cat, cfg]) => {
              if (selectedCategory !== 'all' && selectedCategory !== cat) return null;
              return (
                <g key={cat} transform={`translate(${cfg.cx}, ${cfg.cy})`} opacity={0.35}>
                  <circle
                    r="210"
                    fill="none"
                    stroke={cfg.color}
                    strokeWidth="1"
                    strokeDasharray="4 4"
                    opacity={0.3}
                  />
                  <text
                    y="-192"
                    textAnchor="middle"
                    fill={cfg.color}
                    fontSize="12"
                    fontWeight="bold"
                    letterSpacing="0.05em"
                    className="uppercase select-none pointer-events-none"
                    opacity={0.85}
                  >
                    {cfg.label}
                  </text>
                </g>
              );
            })}

            {/* ==================== EDGES ==================== */}
            {visibleEdges.map((edge) => {
              const srcPos = getNodePosition(edge.source);
              const tgtPos = getNodePosition(edge.target);
              if (!srcPos || !tgtPos) return null;

              const isConnectedToSelected =
                selectedNode &&
                (selectedNode.name === edge.source || selectedNode.name === edge.target);

              const isPrereqEdge =
                selectedNode &&
                neighborhood?.directPrereqs.includes(edge.source) &&
                edge.target === selectedNode.name;

              const isDependentEdge =
                selectedNode &&
                edge.source === selectedNode.name &&
                neighborhood?.directDependents.includes(edge.target);

              const isFullPrereqPathEdge =
                showPrereqPathOnly &&
                neighborhood?.fullPrereqs.includes(edge.source) &&
                (neighborhood?.fullPrereqs.includes(edge.target) || edge.target === selectedNode?.name);

              const isHighlighted =
                isConnectedToSelected || isPrereqEdge || isDependentEdge || isFullPrereqPathEdge;

              const isDimmed = selectedNode && !isHighlighted;

              // Edge colors
              let strokeColor = '#475569';
              let strokeWidth = 1.2;
              let marker = 'url(#graph-arrow-default)';

              if (isPrereqEdge || isFullPrereqPathEdge) {
                strokeColor = '#a855f7';
                strokeWidth = 2.4;
                marker = 'url(#graph-arrow-prereq)';
              } else if (isDependentEdge) {
                strokeColor = '#06b6d4';
                strokeWidth = 2.4;
                marker = 'url(#graph-arrow-active)';
              } else if (isConnectedToSelected) {
                strokeColor = '#818cf8';
                strokeWidth = 2;
                marker = 'url(#graph-arrow-prereq)';
              }

              return (
                <g key={edge.id} opacity={isDimmed ? 0.12 : 0.85}>
                  <line
                    x1={srcPos.x}
                    y1={srcPos.y}
                    x2={tgtPos.x}
                    y2={tgtPos.y}
                    stroke={strokeColor}
                    strokeWidth={strokeWidth}
                    strokeDasharray={
                      edge.relationship === 'related' || edge.relationship === 'commonly_used_with'
                        ? '4 3'
                        : 'none'
                    }
                    markerEnd={marker}
                    className="transition-all duration-200"
                  />
                </g>
              );
            })}

            {/* ==================== NODES ==================== */}
            {filteredNodes.map((node) => {
              const pos = getNodePosition(node.name);
              const isSelected = selectedNode?.name === node.name;
              const isDirectPrereq = neighborhood?.directPrereqs.includes(node.name);
              const isFullPrereq = neighborhood?.fullPrereqs.includes(node.name);
              const isDependent = neighborhood?.directDependents.includes(node.name);
              const isRelated = neighborhood?.related.includes(node.name);

              const isNeighborhoodMember =
                isSelected ||
                (showPrereqPathOnly ? isFullPrereq : isDirectPrereq || isDependent || isRelated);

              const isDimmed = selectedNode && !isNeighborhoodMember;
              const color = getNodeColor(node.category, node.isUserSkill);

              return (
                <g
                  key={node.name}
                  transform={`translate(${pos.x}, ${pos.y})`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedNode(node);
                  }}
                  onMouseDown={(e) => handleNodeMouseDown(e, node.name)}
                  onMouseEnter={(e) => {
                    const rect = svgRef.current?.getBoundingClientRect();
                    if (rect) {
                      setHoveredNode({
                        node,
                        x: e.clientX - rect.left,
                        y: e.clientY - rect.top,
                      });
                    }
                  }}
                  onMouseLeave={() => setHoveredNode(null)}
                  className="cursor-pointer group"
                  opacity={isDimmed ? 0.18 : 1}
                >
                  {/* Selected Pulse Rings */}
                  {isSelected && (
                    <>
                      <circle
                        r="26"
                        fill="none"
                        stroke="#6366f1"
                        strokeWidth="2.5"
                        className="animate-ping"
                        opacity={0.4}
                      />
                      <circle
                        r="24"
                        fill="none"
                        stroke="#06b6d4"
                        strokeWidth="2"
                        strokeDasharray="4 3"
                        className="animate-spin"
                      />
                    </>
                  )}

                  {/* Prerequisite Indicator Halo */}
                  {(isDirectPrereq || (showPrereqPathOnly && isFullPrereq)) && !isSelected && (
                    <circle
                      r="22"
                      fill="none"
                      stroke="#a855f7"
                      strokeWidth="2"
                      strokeDasharray="3 3"
                      className="animate-spin"
                    />
                  )}

                  {/* Dependent Indicator Halo */}
                  {isDependent && !isSelected && (
                    <circle
                      r="22"
                      fill="none"
                      stroke="#06b6d4"
                      strokeWidth="2"
                      strokeDasharray="3 3"
                    />
                  )}

                  {/* Acquired Skill Halo */}
                  {node.isUserSkill && !isSelected && (
                    <circle
                      r="19"
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="1.8"
                      strokeDasharray="3 2"
                      opacity={0.8}
                    />
                  )}

                  {/* Core Node Circle */}
                  <circle
                    r={isSelected ? 16 : 14}
                    fill={color}
                    filter={isSelected ? 'url(#node-glow)' : 'none'}
                    className="transition-all duration-200 group-hover:scale-125"
                  />

                  {/* Node Inner Symbol / Icon */}
                  {node.isUserSkill ? (
                    <text
                      y="4"
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="10"
                      fontWeight="bold"
                      className="select-none pointer-events-none"
                    >
                      ✓
                    </text>
                  ) : (
                    <circle r="3.5" fill="#ffffff" opacity={0.8} />
                  )}

                  {/* Label Backdrop & Text */}
                  <rect
                    x={-(node.name.length * 3.4 + 6)}
                    y="17"
                    width={node.name.length * 6.8 + 12}
                    height="15"
                    rx="4"
                    fill="#070a12"
                    fillOpacity={isSelected ? 0.92 : 0.78}
                    className="pointer-events-none"
                  />
                  <text
                    y="28"
                    textAnchor="middle"
                    fill="currentColor"
                    fontSize={isSelected ? '12' : '11'}
                    fontWeight={isSelected ? '800' : '600'}
                    className="select-none pointer-events-none text-white tracking-wide"
                  >
                    {node.name}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>

        {/* ==================== HOVER TOOLTIP ==================== */}
        {hoveredNode && !selectedNode && (
          <div
            className="absolute pointer-events-none z-40 bg-card/95 backdrop-blur-md border border-border p-3 rounded-xl shadow-2xl space-y-1.5 transition-all text-xs"
            style={{
              left: Math.min(
                hoveredNode.x + 15,
                (containerRef.current?.clientWidth || 800) - 220
              ),
              top: Math.max(10, hoveredNode.y - 65),
              minWidth: '190px',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="font-bold text-foreground flex items-center gap-1.5">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{
                    backgroundColor: getNodeColor(
                      hoveredNode.node.category,
                      hoveredNode.node.isUserSkill
                    ),
                  }}
                />
                <span>{hoveredNode.node.name}</span>
              </div>
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                  hoveredNode.node.isUserSkill
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                    : 'bg-muted text-muted-foreground border border-border'
                }`}
              >
                {hoveredNode.node.isUserSkill ? '✓ Acquired' : '○ Missing'}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t border-border">
              <span>{hoveredNode.node.category}</span>
              <span className="font-medium text-foreground">{hoveredNode.node.difficulty}</span>
            </div>
          </div>
        )}

        {/* ==================== SELECTED NODE DETAILS DRAWER ==================== */}
        {selectedNode && (
          <div className="absolute top-3 right-3 bottom-3 w-84 sm:w-96 bg-card/95 border border-border rounded-2xl p-5 shadow-2xl backdrop-blur-2xl z-40 overflow-y-auto flex flex-col justify-between space-y-4 animate-in slide-in-from-right duration-250">
            <div className="space-y-4">
              {/* Drawer Header */}
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-border">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{
                        backgroundColor: getNodeColor(selectedNode.category, selectedNode.isUserSkill),
                      }}
                    />
                    <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
                      {selectedNode.category}
                    </span>
                  </div>
                  <h3 className="text-xl font-black text-foreground tracking-tight">
                    {selectedNode.name}
                  </h3>
                </div>

                <button
                  onClick={() => {
                    setSelectedNode(null);
                    setIsFocusMode(false);
                    setShowPrereqPathOnly(false);
                  }}
                  className="p-1.5 rounded-lg bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                  title="Close Inspector (Esc)"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Status & Verification Badges */}
              <div className="grid grid-cols-2 gap-2">
                <div
                  className={`p-2.5 rounded-xl border flex items-center gap-2 ${
                    selectedNode.isUserSkill
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                      : 'bg-muted/50 border-border text-muted-foreground'
                  }`}
                >
                  {selectedNode.isUserSkill ? (
                    <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                  )}
                  <div className="text-xs">
                    <div className="font-bold">
                      {selectedNode.isUserSkill ? 'In Candidate Profile' : 'Not Yet Acquired'}
                    </div>
                    {selectedNode.isUserSkill && selectedNode.confidence && (
                      <div className="text-[10px] opacity-80">
                        {Math.round(selectedNode.confidence * 100)}% Evidence Verified
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-muted/50 border border-border flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Difficulty:</span>
                  <span className="font-bold text-foreground">{selectedNode.difficulty}</span>
                </div>
              </div>

              {/* Description */}
              <p className="text-xs text-muted-foreground leading-relaxed">
                {selectedNode.description ||
                  'Essential technical skill within modern software engineering and cloud ecosystems.'}
              </p>

              {/* Dependency Networks */}
              {neighborhood && (
                <div className="space-y-3 pt-2 border-t border-border">
                  {/* Direct Prerequisites */}
                  <div>
                    <div className="text-xs font-bold text-foreground flex items-center gap-1.5 mb-1.5">
                      <GitBranch className="w-3.5 h-3.5 text-purple-500" />
                      <span>Prerequisites Required ({neighborhood.directPrereqs.length})</span>
                    </div>
                    {neighborhood.directPrereqs.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {neighborhood.directPrereqs.map((p) => {
                          const pNode = nodes.find((n) => n.name === p);
                          return (
                            <button
                              key={p}
                              onClick={() => pNode && focusOnNode(pNode)}
                              className="px-2 py-1 rounded-lg bg-purple-50 dark:bg-purple-950/60 hover:bg-purple-100 dark:hover:bg-purple-900 border border-purple-200 dark:border-purple-500/30 text-purple-700 dark:text-purple-300 text-[11px] font-semibold transition-all flex items-center gap-1 group"
                              title="Click to inspect prerequisite"
                            >
                              <span>{p}</span>
                              <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <span className="text-[11px] text-muted-foreground italic">
                        Foundational competency with no required prerequisites.
                      </span>
                    )}
                  </div>

                  {/* Enables Next (Dependents) */}
                  <div>
                    <div className="text-xs font-bold text-foreground flex items-center gap-1.5 mb-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-cyan-500" />
                      <span>Unlocks Next ({neighborhood.directDependents.length})</span>
                    </div>
                    {neighborhood.directDependents.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {neighborhood.directDependents.map((d) => {
                          const dNode = nodes.find((n) => n.name === d);
                          return (
                            <button
                              key={d}
                              onClick={() => dNode && focusOnNode(dNode)}
                              className="px-2 py-1 rounded-lg bg-cyan-50 dark:bg-cyan-950/60 hover:bg-cyan-100 dark:hover:bg-cyan-900 border border-cyan-200 dark:border-cyan-500/30 text-cyan-700 dark:text-cyan-300 text-[11px] font-semibold transition-all flex items-center gap-1 group"
                              title="Click to inspect dependent skill"
                            >
                              <span>{d}</span>
                              <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <span className="text-[11px] text-muted-foreground italic">
                        High-tier specialization skill.
                      </span>
                    )}
                  </div>

                  {/* Related Technologies */}
                  {neighborhood.related.length > 0 && (
                    <div>
                      <div className="text-xs font-bold text-foreground flex items-center gap-1.5 mb-1.5">
                        <Layers className="w-3.5 h-3.5 text-indigo-500" />
                        <span>Related Technologies ({neighborhood.related.length})</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {neighborhood.related.map((r) => {
                          const rNode = nodes.find((n) => n.name === r);
                          return (
                            <button
                              key={r}
                              onClick={() => rNode && focusOnNode(rNode)}
                              className="px-2 py-1 rounded-lg bg-muted/70 hover:bg-muted border border-border text-foreground text-[11px] font-medium transition-all"
                            >
                              {r}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Curated Learning Resources */}
              <div className="pt-2 border-t border-border space-y-2">
                <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-amber-500" />
                  <span>Learning Resources & Documentation</span>
                </div>
                <div className="space-y-1.5">
                  {(SKILL_RESOURCES[selectedNode.name] || [
                    {
                      title: `${selectedNode.name} Official Guides & Documentation`,
                      type: 'Documentation',
                      url: `https://www.google.com/search?q=${encodeURIComponent(
                        selectedNode.name + ' documentation tutorial'
                      )}`,
                    },
                  ]).map((res, idx) => (
                    <a
                      key={idx}
                      href={res.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2.5 rounded-xl bg-muted/40 hover:bg-muted border border-border flex items-center justify-between text-xs text-foreground group transition-colors"
                    >
                      <div className="space-y-0.5 truncate pr-2">
                        <div className="font-semibold truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                          {res.title}
                        </div>
                        <div className="text-[10px] text-muted-foreground uppercase font-mono">
                          {res.type}
                        </div>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 text-muted-foreground group-hover:text-indigo-500 shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="pt-3 border-t border-border space-y-2 shrink-0">
              <Link
                href={`/simulator`}
                className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white text-xs font-bold shadow-md shadow-indigo-600/20 transition-all flex items-center justify-center gap-2"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Simulate Skill in What-If Engine</span>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
