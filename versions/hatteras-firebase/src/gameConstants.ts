import { 
  Zap, 
  Shield, 
  Sword, 
  Brain, 
  Sparkles, 
  Waves, 
  Flame, 
  Anchor, 
  Compass, 
  Skull, 
  Users, 
  TrendingUp, 
  BarChart3, 
  Lock, 
  Eye, 
  History as HistoryIcon, 
  Mic, 
  Volume2, 
  VolumeX, 
  Play, 
  Pause, 
  RefreshCw, 
  Trash2, 
  CheckCircle2, 
  Circle, 
  DollarSign, 
  Briefcase, 
  Rocket, 
  Mail,
  Heart,
  Activity,
  Layers
} from 'lucide-react';
import { Realm, Skill, Tier, Faction, SalesItem, Contestant, AIStage, SurvivorChallenge, AIKnowledgePiece, BusinessAIChallenge, HiddenIdol } from './types';

export const INITIAL_REALM: Realm = {
  id: 'hatteras-landing',
  name: 'Hatteras Landing',
  description: 'The gateway to the island. A place of shifting sands and ancient echoes.',
  lore: 'Generations of islanders have started their journey here, where the sound meets the sea.',
  entities: ['Old Pier', 'Driftwood Shrine', 'Neural Anchor', 'Bull Hooper Memorial'],
  options: ['Explore the Pier', 'Meditate at the Shrine', 'Scan for Signals', 'Visit the Memorial'],
  paths: [
    { id: 'pier', label: 'The Old Pier', description: 'Venture onto the creaking wood.', risk: 'low' },
    { id: 'dunes', label: 'The Shifting Dunes', description: 'Navigate the unpredictable sands.', risk: 'medium' }
  ],
  discoveredItems: [],
  threats: ['Sand Phantoms'],
  npcs: ['The Ferryman']
};

export const AI_STAGES: Record<AIStage, { name: string, description: string }> = {
  nascent: { name: 'Nascent', description: 'A flicker of awareness in the digital void.' },
  aware: { name: 'Aware', description: 'The island begins to perceive its own existence.' },
  sentient: { name: 'Sentient', description: 'A complex consciousness emerges from the data.' },
  transcendent: { name: 'Transcendent', description: 'The AI surpasses human understanding.' },
  singularity: { name: 'Singularity', description: 'The island and the AI become one.' }
};

export const SKILLS: Skill[] = [
  { id: 'surfing', name: 'Wave Mastery', description: 'Navigate the digital tides with ease.', cost: 50, icon: Waves },
  { id: 'fishing', name: 'Data Harvesting', description: 'Extract valuable insights from the stream.', cost: 75, icon: Anchor },
  { id: 'physics', name: 'Physical Prowess', description: 'Master the physical realm of the island.', cost: 100, icon: Zap }
];

export const TIERS: Tier[] = [
  { id: 'initiate', name: 'Initiate', price: 0, description: 'Begin your journey on Hatteras Island.', features: ['Basic Exploration', 'Community Chat', 'Standard AI Learning', 'Secret AI Key Access'] },
  { id: 'paradise_pass', name: 'Paradise Pass', price: 17, description: 'Individual Paradise Pass. Access to the never-ending survival world.', features: ['Founder\'s Resilience Buff', 'Monthly Survivor Buffs', 'Access to all 7 villages', 'Secret AI Key Access'] },
  { id: 'smb_suite', name: 'SMB AI Training Suite', price: 150, description: 'Access to pre-built Generative Agent templates.', features: ['Customer Service Agents', 'Monthly Webinars', 'LangGraph Studio Access', 'Secret AI Key Access'] },
  { id: 'enterprise', name: 'Enterprise Strategy', price: 1000, description: 'Direct strategic collaboration with the Lead Architect.', features: ['Cognitive Consultations with Manny', 'Custom 3D Environments', 'Full AI Control', 'Secret AI Key Access'] }
];

export const FACTIONS: Faction[] = [
  { id: 'surfers', name: 'The Wave Riders', description: 'Seekers of freedom and flow.', bonuses: ['+20% Agility', 'Faster Exploration'] },
  { id: 'keepers', name: 'The Beacon Keepers', description: 'Protectors of the island legacy.', bonuses: ['+20% Defense', 'Enhanced Signal Range'] },
  { id: 'pirates', name: 'The Sound Raiders', description: 'Opportunists of the shifting sands.', bonuses: ['+20% Loot', 'Combat Prowess'] }
];

export const SALES_ITEMS: SalesItem[] = [
  // Survival Items
  { id: 'health_pack', name: 'Neural Patch', description: 'Restore 25 Vitality.', cost: 20, category: 'survival' },
  { id: 'shield_gen', name: 'Signal Shield', description: 'Temporary protection from threats.', cost: 40, category: 'survival' },
  { id: 'neural_boost', name: 'Evolution Spark', description: 'Instantly gain 0.05 Evolution.', cost: 100, category: 'survival' },
  { id: 'branded_machete', name: 'Branded Machete', description: 'Features the "Pick Your Tools" logo. Essential for searching the Buxton Woods.', cost: 5, category: 'survival' },
  { id: 'pro_fishing_rod', name: 'Professional Fishing Rod', description: 'Features the "Pick Your Tools" logo. Improves Catch Fish outcomes.', cost: 7, category: 'survival' },
  
  // Business Workflows (DIY)
  { id: 'automated_social_workflow', name: 'Social Resonance Workflow', description: 'Self-service AI workflow for automated social media engagement.', cost: 150, category: 'workflow' },
  { id: 'email_marketing_agent', name: 'Neural Outreach Agent', description: 'Individual AI application for personalized email marketing campaigns.', cost: 200, category: 'workflow' },
  { id: 'smb_growth_bundle', name: 'SMB Growth Package', description: 'A combo of 3 top-tier AI workflows for business expansion.', cost: 450, category: 'package' },
  
  // Implementation Services (DFY - Fair Market Value)
  { id: 'custom_ai_implementation', name: 'Expert AI Implementation', description: 'Fair Market Value service: We implement a custom AI solution for your business.', cost: 1500, category: 'implementation' },
  { id: 'enterprise_workflow_setup', name: 'Enterprise Strategy Setup', description: 'Full implementation of advanced business elevation tools by our team.', cost: 2500, category: 'implementation' },
  
  // Monitoring Tools
  { id: 'neural_nexus_monitor', name: 'Neural Nexus Monitor', description: 'Real-time dashboard to monitor all your AI business workflows.', cost: 300, category: 'monitoring' },
  { id: 'competitor_ai_tracker', name: 'Competitor AI Tracker', description: 'Monitor competitor AI strategies and market shifts in real-time.', cost: 350, category: 'monitoring' },
  
  // Special Items
  { id: 'secret_ai_key', name: 'Secret AI Key', description: 'Elevate your business with the ultimate AI secret. Unlocks advanced business elevation tools.', cost: 500, category: 'workflow' },
  { id: 'survivor_buff', name: 'Survivor Buff', description: 'A monthly recurring item for Paradise Members.', cost: 0, category: 'survival', isMemberOnly: true }
];

export const VILLAGES = [
  'Rodanthe',
  'Waves',
  'Salvo',
  'Avon',
  'Buxton',
  'Frisco',
  'Hatteras Village'
];

export const ZONES = [
  { id: 'beaches', name: 'Beaches', description: 'High-energy coastal environment.' },
  { id: 'dunes', name: 'Dunes', description: 'Stabilized by grasses and shrubs.' },
  { id: 'maritime_forests', name: 'Maritime Forests', description: 'Dense trees and shrubs, ideal for foraging.' },
  { id: 'salt_marshes', name: 'Salt Marshes', description: 'Biologically rich estuary, ideal for fishing.' },
  { id: 'memorial', name: 'Bull Hooper Memorial', description: 'A technical Safe Zone and narrative anchor. Zero-collision coordinates.' }
];

export const SURVIVOR_CHALLENGES: SurvivorChallenge[] = [
  { id: 'tower-climb', title: 'The Water Tower', type: 'physical', description: 'Climb the tower in the water and get to the top first.', difficulty: 7, reward: 100 },
  { id: 'canoe-race', title: 'Sound Crossing', type: 'physical', description: 'Get in a canoe and row hard to the other side.', difficulty: 6, reward: 150 },
  { id: 'fire-making', title: 'The Spark of Life', type: 'physical', description: 'First to build a fire that burns through the rope.', difficulty: 8, reward: 200 },
  { id: 'puzzle-solve', title: 'Neural Nexus', type: 'strategic', description: 'Solve a complex AI-driven puzzle to unlock island secrets.', difficulty: 5, reward: 300 }
];

export const AI_KNOWLEDGE_PIECES: Omit<AIKnowledgePiece, 'timestamp'>[] = [
  { id: 'piece-1', title: 'Social Dynamics', description: 'Understanding how tribe members interact.', category: 'social' },
  { id: 'piece-2', title: 'Resource Optimization', description: 'Using AI to manage camp supplies.', category: 'technical' },
  { id: 'piece-3', title: 'Strategic Voting', description: 'Predicting Tribal Council outcomes.', category: 'strategic' },
  { id: 'piece-4', title: 'Wilderness Survival', description: 'AI-assisted foraging and shelter building.', category: 'survival' },
  { id: 'piece-5', title: 'BDI Architecture', description: 'Belief-Desire-Intention logic for cognitive agents.', category: 'technical' },
  { id: 'piece-6', title: 'Trust Signaling', description: 'Using trinary voting (+1, 0, -1) to vet participants.', category: 'social' }
];

export const TRIBE_LEVELS = [
  { level: 1, name: 'The Croatan', difficulty: 'Normal' },
  { level: 2, name: 'The Kinnakeet', difficulty: 'Hard' },
  { level: 3, name: 'The Chicamacomico', difficulty: 'Extreme' },
  { level: 4, name: 'The Rodanthe', difficulty: 'Master' },
  { level: 5, name: 'The Waves', difficulty: 'Grandmaster' },
  { level: 6, name: 'The Salvo', difficulty: 'Elite' },
  { level: 7, name: 'The Avon', difficulty: 'Legendary' },
  { level: 8, name: 'The Buxton', difficulty: 'Mythic' },
  { level: 9, name: 'The Frisco', difficulty: 'Divine' },
  { level: 10, name: 'The Hatteras', difficulty: 'Singularity' }
];

export const BUSINESS_CHALLENGES: BusinessAIChallenge[] = [
  {
    id: 'biz-1',
    title: 'Customer Support Scaling',
    problem: 'Your small e-commerce shop is getting 500 emails a day. How can AI help you respond faster without hiring 5 people?',
    solutionHint: 'Think about automated classification and draft generation.',
    category: 'customer_service',
    difficulty: 'easy'
  },
  {
    id: 'biz-2',
    title: 'Inventory Prediction',
    problem: 'You own a boutique on the island. You often run out of popular items but have too much of others. How can AI optimize your stock?',
    solutionHint: 'Predictive analytics based on historical sales and seasonal trends.',
    category: 'operations',
    difficulty: 'medium'
  },
  {
    id: 'biz-3',
    title: 'Personalized Marketing',
    problem: 'Your marketing emails have a low open rate. How can AI make your content more relevant to each individual customer?',
    solutionHint: 'Dynamic content generation and user behavior analysis.',
    category: 'marketing',
    difficulty: 'medium'
  },
  {
    id: 'biz-4',
    title: 'Financial Forecasting',
    problem: 'Cash flow is tight. How can AI help you predict your bank balance 3 months from now?',
    solutionHint: 'Time-series forecasting using past revenue and expense data.',
    category: 'finance',
    difficulty: 'hard'
  }
];

export const INITIAL_IDOLS: HiddenIdol[] = [
  { id: 'idol-1', location: 'Driftwood Shrine', isFound: false, challengeId: 'biz-1' },
  { id: 'idol-2', location: 'Old Pier', isFound: false, challengeId: 'biz-2' },
  { id: 'idol-3', location: 'Neural Anchor', isFound: false, challengeId: 'biz-3' }
];

export const INITIAL_CONTESTANTS: Contestant[] = [
  { 
    id: 'player', 
    name: 'You', 
    archetype: 'The Strategist', 
    threatLevel: 5, 
    loyalty: 10, 
    strategicAbility: 8, 
    physicalAbility: 7, 
    status: 'active', 
    isPlayer: true,
    role: 'villager',
    bdi: { beliefs: ['I am safe'], desires: ['Survive'], intentions: ['Gather resources'] }
  },
  { 
    id: 'ai-1', 
    name: 'Mako', 
    archetype: 'The Athlete', 
    threatLevel: 7, 
    loyalty: 6, 
    strategicAbility: 4, 
    physicalAbility: 9, 
    status: 'active', 
    isPlayer: false,
    role: 'villager',
    bdi: { beliefs: ['The player is trustworthy'], desires: ['Win challenges'], intentions: ['Train'] }
  },
  { 
    id: 'ai-2', 
    name: 'Coral', 
    archetype: 'The Socialite', 
    threatLevel: 4, 
    loyalty: 8, 
    strategicAbility: 6, 
    physicalAbility: 5, 
    status: 'active', 
    isPlayer: false,
    role: 'wolf',
    bdi: { beliefs: ['Mako is a threat'], desires: ['Eliminate villagers'], intentions: ['Sow discord'] }
  },
  { 
    id: 'ai-3', 
    name: 'Drift', 
    archetype: 'The Wildcard', 
    threatLevel: 6, 
    loyalty: 4, 
    strategicAbility: 7, 
    physicalAbility: 6, 
    status: 'active', 
    isPlayer: false,
    role: 'villager',
    bdi: { beliefs: ['Something is wrong'], desires: ['Find the truth'], intentions: ['Observe others'] }
  },
  { 
    id: 'ai-4', 
    name: 'Shell', 
    archetype: 'The Provider', 
    threatLevel: 3, 
    loyalty: 9, 
    strategicAbility: 5, 
    physicalAbility: 8, 
    status: 'active', 
    isPlayer: false,
    role: 'villager',
    bdi: { beliefs: ['We must work together'], desires: ['Keep camp running'], intentions: ['Cook food'] }
  }
];

export const AI_TRAITS = [
  { id: 'resilience', name: 'Coastal Resilience', description: 'The AI learns to withstand setbacks.', bonus: '+10% Vitality Recovery' },
  { id: 'adaptation', name: 'Neural Adaptation', description: 'The AI evolves faster from challenges.', bonus: '+15% Evolution Speed' },
  { id: 'empathy', name: 'Social Resonance', description: 'The AI understands human connections.', bonus: '+20% Alliance Trust' }
];

export interface PillarDefinition {
  id: string;
  name: string;
  color: string;
  description: string;
  icon: any;
}

export const PILLARS: PillarDefinition[] = [
  { id: 'business', name: 'Business', color: '#FACC15', description: 'Professional assets and brand strategy.', icon: Briefcase },
  { id: 'clients', name: 'Clients', color: '#EF4444', description: 'Project-specific work for SMB/Enterprise tiers.', icon: Users },
  { id: 'content', name: 'Content', color: '#F97316', description: 'Material for YouTube thumbnails, social media, and marketing.', icon: Sparkles },
  { id: 'learning', name: 'Learning', color: '#3B82F6', description: 'Research frameworks, maps, and study material.', icon: Brain },
  { id: 'health', name: 'Health', color: '#10B981', description: 'Personal health data, skincare, and medical logs.', icon: Activity },
  { id: 'home', name: 'Home', color: '#6366F1', description: 'Records of physical belongings and equipment.', icon: Anchor },
  { id: 'finance', name: 'Personal Finance', color: '#22C55E', description: 'Receipts, statements, and financial planning.', icon: DollarSign },
  { id: 'travel', name: 'Travel', color: '#8B5CF6', description: 'Chronological records of trips and locations.', icon: Compass },
  { id: 'family', name: 'Family', color: '#EC4899', description: 'Private records for family members.', icon: Heart },
  { id: 'friends', name: 'Friends', color: '#06B6D4', description: 'Shared social memories.', icon: Users },
  { id: 'entertainment', name: 'Entertainment', color: '#A855F7', description: 'Interests, hobbies, and digital media.', icon: Zap },
  { id: 'organization', name: 'ADHD/Organization', color: '#64748B', description: 'Specialized logs to manage life complexity.', icon: Layers },
  { id: 'frameworks', name: 'Frameworks/Charts', color: '#475569', description: 'Visual tools, Venn diagrams, and documentation.', icon: BarChart3 }
];
