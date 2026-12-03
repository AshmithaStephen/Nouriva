'use client'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import Image from 'next/image'
import {
  ArrowUpRight,
  ArrowRight,
  Leaf,
  Heart,
  Utensils,
  Users,
  Building2,
  Sprout,
  ShieldCheck,
  Sparkles,
  ScanLine,
  Truck,
  Package,
  MapPin,
  Clock,
  Check,
  X,
  Bell,
  Menu,
  Plus,
  LayoutDashboard,
  History,
  LogOut,
  Upload,
  ChevronRight,
  Globe2,
  MoveUpRight,
  Search,
  CircleCheck,
  HandHeart,
} from 'lucide-react'
import Earth from './Earth'

type User = { name: string; role: string }
type RecordItem = {
  id: string
  foodName: string
  category: string
  quantity: number
  status: string
  createdAt: string
}
type Panel = 'donate' | 'explore' | 'dashboard' | 'login' | 'signup' | 'journey' | null
const examples = [
  {
    name: 'Farm-fresh vegetables',
    category: 'Produce',
    donor: 'The Green Table',
    quantity: 25,
    distance: '1.2',
    time: '2 hours',
    image: 'photo-1540420773420-3366772f4999',
  },
  {
    name: 'Freshly baked goodness',
    category: 'Bakery',
    donor: 'Sunday Bakehouse',
    quantity: 18,
    distance: '2.4',
    time: '4 hours',
    image: 'photo-1509440159596-0249088772ff',
  },
  {
    name: 'Wholesome, ready-to-go meals',
    category: 'Prepared meals',
    donor: 'Harvest Kitchen',
    quantity: 40,
    distance: '3.1',
    time: '1 hour',
    image: 'photo-1512621776951-a57141f2eefd',
  },
]
const ngos = [
  { name: 'Robin Hood Army', distance: '1.2 km', capacity: '50 meals', score: 98 },
  { name: 'Community Care Kitchen', distance: '2.8 km', capacity: '100 meals', score: 94 },
  { name: 'The Giving Table', distance: '4.1 km', capacity: '30 meals', score: 89 },
]
function Counter({ value, suffix }: { value: number; suffix: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [count, setCount] = useState(0)
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          setCount(value)
          return
        }
        const start = performance.now()
        let frame: number
        const tick = (now: number) => {
          const p = Math.min((now - start) / 1400, 1)
          setCount(Math.round(value * (1 - Math.pow(1 - p, 3))))
          if (p < 1) frame = requestAnimationFrame(tick)
        }
        frame = requestAnimationFrame(tick)
        return () => cancelAnimationFrame(frame)
      },
      { threshold: 0.5 },
    )
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [value])
  return (
    <span ref={ref}>
      {count.toLocaleString()}
      {suffix}
    </span>
  )
}
export default function Nouriva() {
  const [panel, setPanel] = useState<Panel>(null)
  const [mobile, setMobile] = useState(false)
  const [user, setUser] = useState<User | null>(null)
  const [role, setRole] = useState('donor')
  const [dashTab, setDashTab] = useState('Overview')
  const [records, setRecords] = useState<RecordItem[]>([])
  const [notifications, setNotifications] = useState(false)
  const [unread, setUnread] = useState(true)
  const [filter, setFilter] = useState('All food')
  const [query, setQuery] = useState('')
  const [toast, setToast] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [preview, setPreview] = useState('')
  const [recognized, setRecognized] = useState(false)
  const [matches, setMatches] = useState<Record<string, string>>({})
  const [stage, setStage] = useState(0)
  const [verification, setVerification] = useState(0)
  const [foodName, setFoodName] = useState('')
  const [category, setCategory] = useState('Produce')
  const [description, setDescription] = useState('')
  const modalRef = useRef<HTMLDivElement>(null)
  const previousFocus = useRef<HTMLElement | null>(null)
  const show = (next: Panel) => {
    setError('')
    setPanel(next)
    setMobile(false)
  }
  const notify = (message: string) => {
    setToast(message)
    setUnread(true)
  }
  const loadRecords = async () => {
    try {
      const res = await fetch('/api/donations')
      if (!res.ok) throw new Error()
      const data = await res.json()
      setRecords(data.docs ?? [])
    } catch {
      setError('Unable to load donations. Please try again.')
    }
  }
  useEffect(() => {
    fetch('/api/account')
      .then((r) => r.json())
      .then((data) => {
        if (data.user) {
          setUser(data.user)
          setRole(data.user.role)
        }
      })
      .catch(() => {})
  }, [])
  useEffect(() => {
    if (panel === 'dashboard') loadRecords()
  }, [panel])
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(''), 4500)
    return () => clearTimeout(timer)
  }, [toast])
  useEffect(() => {
    if (!panel) return
    previousFocus.current = document.activeElement as HTMLElement
    document.body.style.overflow = 'hidden'
    modalRef.current?.focus()
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPanel(null)
      if (event.key === 'Tab') {
        const items = modalRef.current?.querySelectorAll<HTMLElement>(
          'button, a, input, select, textarea, [tabindex="0"]',
        )
        if (!items?.length) return
        const first = items[0],
          last = items[items.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', key)
    return () => {
      document.body.style.overflow = ''
      document.removeEventListener('keydown', key)
      previousFocus.current?.focus()
    }
  }, [panel])
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview)
    },
    [preview],
  )
  async function authenticate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const form = new FormData(event.currentTarget)
    try {
      const response = await fetch('/api/account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...Object.fromEntries(form), mode: panel }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error)
      setUser(data.user)
      setRole(data.user.role)
      show('dashboard')
      notify('Welcome to the NOURIVA community.')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Please try again.')
    } finally {
      setBusy(false)
    }
  }
  async function donate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/donations', {
        method: 'POST',
        body: new FormData(event.currentTarget),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error)
      notify('Your donation is saved. Thank you for making a difference.')
      setFoodName('')
      setPreview('')
      setRecognized(false)
      show('dashboard')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to save donation.')
    } finally {
      setBusy(false)
    }
  }
  const filtered = examples.filter(
    (item) =>
      (filter === 'All food' || item.category === filter) &&
      item.name.toLowerCase().includes(query.toLowerCase()),
  )
  const primary =
    'inline-flex items-center justify-center gap-3 rounded-lg bg-[#214e38] px-6 py-3.5 text-sm font-medium text-white transition hover:bg-[#153c28] hover:shadow-lg hover:shadow-[#214e38]/10'
  const secondary =
    'inline-flex items-center justify-center gap-3 rounded-lg border border-[#214e38]/25 bg-transparent px-6 py-3.5 text-sm font-medium text-[#214e38] transition hover:bg-[#e8f0e5]'
  const input =
    'w-full rounded-lg border border-[#dce2d7] bg-white px-3.5 py-3 text-sm outline-none focus:border-[#214e38] focus:ring-2 focus:ring-[#214e38]/10'
  function FoodCards() {
    return (
      <div className="grid gap-6 md:grid-cols-3">
        {filtered.map((food, i) => (
          <article
            key={food.name}
            className="group overflow-hidden rounded-2xl border border-[#e4e7dc] bg-white transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-[#214e38]/5"
          >
            <div className="relative h-52 overflow-hidden">
              <Image
                src={`https://images.unsplash.com/${food.image}?auto=format&fit=crop&w=800&q=85`}
                alt={food.name}
                fill
                sizes="(max-width: 768px) 90vw, 30vw"
                className="object-cover transition duration-700 group-hover:scale-105"
              />
              <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-[10px] font-semibold text-[#214e38]">
                {food.category}
              </span>
              <span className="absolute bottom-3 right-3 rounded-full bg-[#242a25]/70 px-2.5 py-1 text-[10px] text-white">
                Demo listing
              </span>
            </div>
            <div className="p-5">
              <div className="mb-2 flex items-center gap-1.5 text-[11px] text-[#7b817a]">
                <Building2 size={13} />
                {food.donor}
                <ShieldCheck size={13} className="text-[#618858]" />
              </div>
              <h3 className="text-base font-semibold tracking-tight">{food.name}</h3>
              <div className="my-4 flex justify-between border-b border-[#eef0e8] pb-4 text-xs text-[#70766d]">
                <span>{food.quantity} portions available</span>
                <span className="flex items-center gap-1">
                  <Clock size={12} />
                  {food.time} left
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1 text-xs text-[#70766d]">
                  <MapPin size={13} />
                  {food.distance} km away
                </span>
                <button
                  onClick={() => {
                    setStage(0)
                    show('journey')
                  }}
                  className="flex items-center gap-2 text-xs font-semibold text-[#214e38]"
                >
                  View donation <ArrowUpRight size={16} />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    )
  }
  return (
    <div className="min-h-screen overflow-x-clip bg-[#faf8f2] text-[#242a25]">
      <header className="relative z-30 border-b border-[#214e38]/8">
        <div className="mx-auto flex h-[88px] max-w-[1280px] items-center justify-between px-6 lg:px-10">
          <a href="#home" aria-label="Nouriva home" className="flex items-center gap-2.5">
            <span className="brand-mark">
              <Sprout size={26} strokeWidth={1.7} />
            </span>
            <span className="text-[25px] font-extrabold tracking-[-1.1px] text-[#214e38]">
              NOURIVA<span className="ml-0.5 text-[#8ca17e]">.</span>
            </span>
          </a>
          <nav className="hidden items-center gap-7 text-[12px] font-medium text-[#60675d] lg:flex">
            <a href="#home" className="text-[#214e38]">
              Home
            </a>
            <a href="#how-it-works">How It Works</a>
            <button onClick={() => show('explore')}>Explore Donations</button>
            <a href="#impact">Our Impact</a>
            <a href="#about">About Us</a>
          </nav>
          <div className="flex items-center gap-5">
            <div className="relative">
              <button
                className="relative flex"
                aria-label="Open notifications"
                onClick={() => {
                  setNotifications(!notifications)
                  setUnread(false)
                }}
              >
                <Bell size={19} strokeWidth={1.6} />
                {unread && (
                  <span className="absolute right-0 top-0 h-1.5 w-1.5 rounded-full bg-[#e9a94b]" />
                )}
              </button>
              {notifications && (
                <div className="absolute -right-16 top-9 w-80 rounded-2xl border border-[#e1e5db] bg-white p-5 shadow-2xl">
                  <div className="mb-4 flex justify-between">
                    <h3 className="font-semibold">Notifications</h3>
                    <button
                      aria-label="Close notifications"
                      onClick={() => setNotifications(false)}
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <p className="mb-2 text-xs font-medium text-[#214e38]">
                    Welcome to a less wasteful world
                  </p>
                  <p className="text-xs leading-relaxed text-[#747b70]">
                    Your next act of kindness starts with a little extra. Create a donation to get
                    started.
                  </p>
                  <p className="mt-4 border-t border-[#edf0e8] pt-3 text-[10px] text-[#8b9187]">
                    Demo notification · Just now
                  </p>
                </div>
              )}
            </div>
            <button
              onClick={() => show(user ? 'dashboard' : 'login')}
              className="hidden text-xs font-semibold sm:block"
            >
              {user ? 'My dashboard' : 'Login'}
            </button>
            <button
              onClick={() => show(user ? 'donate' : 'signup')}
              className={`${primary} hidden !px-4 !py-3 !text-xs sm:inline-flex`}
            >
              Get Started <ArrowUpRight size={14} />
            </button>
            <button
              aria-label="Toggle navigation"
              className="lg:hidden"
              onClick={() => setMobile(!mobile)}
            >
              {mobile ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
        {mobile && (
          <nav className="absolute inset-x-0 top-full flex flex-col gap-5 border-b border-[#e1e5db] bg-[#faf8f2] p-6 text-sm shadow-lg">
            <a href="#home" onClick={() => setMobile(false)}>
              Home
            </a>
            <a href="#how-it-works" onClick={() => setMobile(false)}>
              How It Works
            </a>
            <button className="text-left" onClick={() => show('explore')}>
              Explore Donations
            </button>
            <a href="#impact" onClick={() => setMobile(false)}>
              Our Impact
            </a>
            <a href="#about" onClick={() => setMobile(false)}>
              About Us
            </a>
            <button className="text-left" onClick={() => show(user ? 'dashboard' : 'login')}>
              Login / Dashboard
            </button>
          </nav>
        )}
      </header>
      <main>
        <section
          id="home"
          className="relative mx-auto grid max-w-[1280px] items-center gap-2 px-6 pb-10 pt-12 md:grid-cols-[1fr_1.08fr] md:pb-16 md:pt-10 lg:px-10"
        >
          <div className="relative z-10 pt-3 md:pb-3">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#d9e3d1] bg-[#edf2e6] py-2 pl-3 pr-4 text-[10px] font-medium tracking-wide text-[#42613c]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#6c8e54]" /> A little less waste. A lot
              more possibility. <ArrowUpRight size={12} />
            </div>
            <h1 className="max-w-[600px] text-[clamp(44px,4.7vw,66px)] font-semibold leading-[1.09] tracking-[-3px]">
              Good Food
              <br />
              Deserves a<br />
              <span className="relative text-[#214e38]">
                Second Chance.
                <svg
                  viewBox="0 0 440 15"
                  className="absolute -bottom-3 left-0 w-[97%] text-[#c9d5b7]"
                  fill="none"
                >
                  <path
                    d="M3 10Q220 -3 437 7M35 14Q230 4 400 10"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>
            <p className="mb-8 mt-8 max-w-[430px] text-[13px] leading-[1.9] text-[#72766c]">
              An intelligent platform transforming surplus food into meaningful impact by connecting
              those who have extra with communities that need it.
            </p>
            <div className="flex flex-wrap gap-3">
              <button onClick={() => show('donate')} className={primary}>
                Donate Food <ArrowUpRight size={17} />
              </button>
              <button onClick={() => show('explore')} className={secondary}>
                Find Food <ArrowUpRight size={17} />
              </button>
            </div>
            <div className="mt-8 flex items-center gap-3">
              <div className="flex -space-x-2">
                {['#ccad89', '#8e9e89', '#c9c1ac', '#a9b29b'].map((color, i) => (
                  <span
                    key={color}
                    className="grid h-8 w-8 place-items-center overflow-hidden rounded-full border-2 border-[#faf8f2] text-[#fffdf6]"
                    style={{ backgroundColor: color }}
                  >
                    <Users size={17 - (i % 2)} />
                  </span>
                ))}
              </div>
              <div className="text-[10px] leading-5 text-[#747b70]">
                <span className="font-semibold text-[#424f3e]">Small actions. Shared purpose.</span>
                <br />
                Be part of a growing circle of good.
              </div>
            </div>
          </div>
          <div className="relative -mx-2 md:-mr-5">
            <Earth />
            <p className="absolute bottom-[2%] left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap text-[9px] tracking-[1.3px] text-[#7b8870]">
              <Globe2 size={12} /> ONE PLANET. COUNTLESS POSSIBILITIES.
            </p>
          </div>
          <div className="col-span-full mt-6 flex flex-wrap items-center justify-center gap-x-10 gap-y-3 border-t border-[#e5e7dc] pt-7 text-[10px] text-[#727b6c]">
            <span className="flex items-center gap-2">
              <ShieldCheck size={15} className="text-[#618154]" /> Built for safe, responsible
              giving
            </span>
            <span className="flex items-center gap-2">
              <Sparkles size={15} className="text-[#618154]" /> Intelligent NGO matching
            </span>
            <span className="flex items-center gap-2">
              <ScanLine size={15} className="text-[#618154]" /> Every handoff, accounted for
            </span>
          </div>
        </section>
        <section id="impact" className="scroll-mt-8 border-y border-[#dfe6d6] bg-[#edf2e8]">
          <div className="mx-auto max-w-[1200px] px-6 py-10">
            <div className="mb-7 flex items-center justify-center gap-2 text-[10px] font-medium uppercase tracking-[1.8px] text-[#77866c]">
              A glimpse of what we can achieve{' '}
              <span className="rounded border border-[#cbd7c1] px-1.5 py-0.5 text-[8px] tracking-wider">
                DEMO IMPACT
              </span>
            </div>
            <div className="grid grid-cols-2 gap-y-8 md:grid-cols-4">
              {[
                { icon: Utensils, value: 12500, suffix: '+', label: 'Meals Rescued' },
                { icon: Users, value: 850, suffix: '+', label: 'Food Donors' },
                { icon: Building2, value: 120, suffix: '+', label: 'Partner NGOs' },
                { icon: Leaf, value: 8200, suffix: ' kg', label: 'Food Waste Reduced' },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-center gap-3 border-[#d5dfcd] md:border-r md:last:border-r-0"
                >
                  <item.icon
                    size={29}
                    strokeWidth={1.2}
                    className="hidden text-[#6a815c] sm:block"
                  />
                  <div>
                    <p className="text-[30px] font-semibold leading-tight tracking-[-1.2px] text-[#214e38]">
                      <Counter value={item.value} suffix={item.suffix} />
                    </p>
                    <p className="mt-1 text-[11px] text-[#737e6c]">{item.label}</p>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-6 text-center text-[9px] text-[#8a9482]">
              Illustrative statistics for this platform demo, not real-world impact claims.
            </p>
          </div>
        </section>
        <section id="how-it-works" className="mx-auto max-w-[1200px] scroll-mt-12 px-6 py-20">
          <div className="mb-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="eyebrow">SIMPLE STEPS. MEANINGFUL CHANGE.</p>
              <h2 className="mt-3 text-[36px] font-semibold leading-tight tracking-[-1.4px]">
                From extra to extraordinary.
              </h2>
            </div>
            <p className="max-w-[300px] text-xs leading-6 text-[#7c8177]">
              Good intentions deserve a simple way forward.
              <br />
              We take care of the connections.
            </p>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {[
              {
                icon: Package,
                title: 'You share.',
                text: 'A few details. A quick photo. Give your surplus food a new purpose.',
                tag: '01',
                color: 'bg-[#edf1e5]',
              },
              {
                icon: Sparkles,
                title: 'We connect.',
                text: 'Intelligent matching connects your donation with the right NGO nearby.',
                tag: '02',
                color: 'bg-[#f4eddf]',
              },
              {
                icon: Truck,
                title: 'Together, we nourish.',
                text: 'Coordinate a pickup, verify the handoff, and watch your kindness go further.',
                tag: '03',
                color: 'bg-[#e8eee8]',
              },
            ].map((step, i) => (
              <button
                onClick={() => {
                  setStage(i)
                  show('journey')
                }}
                key={step.title}
                className={`dimension-card relative rounded-2xl border border-[#e1e4d8] ${step.color} p-7 text-left`}
              >
                <span className="absolute right-6 top-6 text-[11px] text-[#8b9581]">
                  / {step.tag}
                </span>
                <div className="relative mb-7 mt-3 flex h-24 items-center justify-center">
                  <div className="absolute bottom-2 h-5 w-24 rounded-[50%] bg-[#214e38]/10 blur-md" />
                  <div className="icon-3d flex h-[78px] w-[78px] items-center justify-center rounded-[22px] border border-white/80 bg-gradient-to-br from-white to-[#dce5d1] text-[#45653c] shadow-[8px_12px_15px_#214e3818,inset_0_0_10px_#ffffff] ">
                    <step.icon size={36} strokeWidth={1.3} />
                  </div>
                </div>
                <h3 className="text-lg font-semibold tracking-[-.5px]">{step.title}</h3>
                <p className="mt-3 max-w-[270px] text-xs leading-[1.9] text-[#787f70]">
                  {step.text}
                </p>
                <ArrowUpRight size={17} className="absolute bottom-7 right-6 text-[#687d5c]" />
              </button>
            ))}
          </div>
          <div className="mt-7 text-center">
            <button
              onClick={() => {
                setStage(0)
                show('journey')
              }}
              className="inline-flex items-center gap-2 text-xs font-medium text-[#4f6845]"
            >
              See a little kindness in motion <ArrowRight size={14} />
            </button>
          </div>
        </section>
        <section id="donations" className="border-y border-[#e9e9dd] bg-[#f5f4ec]">
          <div className="mx-auto max-w-[1200px] px-6 py-16">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
              <div>
                <p className="eyebrow">GOOD FOOD. WAITING FOR A NEW BEGINNING.</p>
                <h2 className="mt-3 text-[34px] font-semibold tracking-[-1.3px]">
                  A little extra, near you.
                </h2>
              </div>
              <button
                onClick={() => show('explore')}
                className="flex items-center gap-2 text-xs font-semibold text-[#214e38]"
              >
                Explore donations <ArrowUpRight size={16} />
              </button>
            </div>
            <FoodCards />
          </div>
        </section>
        <section
          id="about"
          className="mx-auto grid max-w-[1200px] gap-12 px-6 py-20 md:grid-cols-2 md:items-center"
        >
          <div className="relative overflow-hidden rounded-[28px] bg-[#e8ede0] p-8 md:p-10">
            <div className="mb-16 flex items-center gap-2 text-xs text-[#617654]">
              <Leaf size={17} /> A better food future
            </div>
            <Globe2
              size={155}
              strokeWidth={0.6}
              className="absolute -right-3 top-14 text-[#80976d]/40"
            />
            <p className="relative max-w-[250px] text-3xl font-medium leading-tight tracking-[-1px] text-[#214e38]">
              Less in landfills.
              <br />
              More on tables.
              <br />
              <span className="text-[#829273]">Better for everyone.</span>
            </p>
            <div className="mt-7 flex items-center gap-2 text-[10px] text-[#6c7c60]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#78915d]" /> Turning Surplus Into
              Sustenance.
            </div>
          </div>
          <div>
            <p className="eyebrow">TECHNOLOGY WITH A HUMAN HEART</p>
            <h2 className="mb-5 mt-3 text-[35px] font-semibold leading-tight tracking-[-1.4px]">
              The future of food
              <br />
              is a little more shared.
            </h2>
            <p className="text-xs leading-[1.95] text-[#767e6e]">
              Perfectly good food shouldn’t go to waste while communities go without. NOURIVA brings
              restaurants, hotels, households, NGOs and volunteers together to close that gap—one
              thoughtful connection at a time.
            </p>
            <div className="mt-6 flex gap-6 text-[10px] font-medium text-[#4e6942]">
              <span className="flex items-center gap-1.5">
                <ShieldCheck size={15} /> Responsible by design
              </span>
              <span className="flex items-center gap-1.5">
                <Heart size={15} /> Community at heart
              </span>
            </div>
          </div>
        </section>
        <section className="mx-6 mb-14 rounded-3xl bg-[#214e38] text-center text-[#faf8f2] md:mx-auto md:max-w-[1152px]">
          <div className="relative overflow-hidden px-5 py-14">
            <Leaf
              className="absolute -left-8 top-3 -rotate-12 text-[#6d9162]/20"
              size={190}
              strokeWidth={0.7}
            />
            <Sprout
              className="absolute -right-5 bottom-0 rotate-12 text-[#6d9162]/20"
              size={210}
              strokeWidth={0.7}
            />
            <p className="relative text-[9px] uppercase tracking-[2px] text-[#bed1b2]">
              YOUR EXTRA CAN BE SOMEONE’S ENOUGH.
            </p>
            <h2 className="relative mb-6 mt-4 text-[34px] font-medium tracking-[-1px]">
              A better world starts with your next meal.
            </h2>
            <button
              onClick={() => show('donate')}
              className="relative inline-flex items-center gap-3 rounded-lg bg-[#e9a94b] px-6 py-3.5 text-xs font-semibold text-[#283d26] transition hover:bg-[#f0ba69]"
            >
              Be part of the change <ArrowUpRight size={16} />
            </button>
            <p className="relative mt-4 text-[9px] text-[#b1c2a6]">
              Share food. Spread kindness. Leave a lighter footprint.
            </p>
          </div>
        </section>
      </main>
      <footer className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-5 border-t border-[#e5e6da] px-6 py-8">
        <a
          href="#home"
          className="flex items-center gap-2 text-xl font-extrabold tracking-[-1px] text-[#214e38]"
        >
          <Sprout size={23} /> NOURIVA.
        </a>
        <p className="text-[10px] text-[#858b7c]">
          © {new Date().getFullYear()} NOURIVA. Turning Surplus Into Sustenance.
        </p>
        <button
          onClick={() => {
            setRole('donor')
            show('dashboard')
          }}
          className="flex items-center gap-2 text-[10px] text-[#69765f]"
        >
          Explore the platform demo <ArrowUpRight size={13} />
        </button>
      </footer>
      {panel && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#17281c]/45 p-3 backdrop-blur-sm sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setPanel(null)
          }}
        >
          <div
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-label={
              panel === 'donate'
                ? 'Donate food'
                : panel === 'dashboard'
                  ? 'Your workspace'
                  : panel === 'journey'
                    ? 'Donation journey demo'
                    : panel === 'explore'
                      ? 'Explore donations'
                      : 'Nouriva account'
            }
            tabIndex={-1}
            className={`relative max-h-[92dvh] w-full overflow-y-auto rounded-2xl bg-[#faf8f2] shadow-2xl outline-none ${panel === 'dashboard' || panel === 'explore' ? 'max-w-5xl' : panel === 'login' || panel === 'signup' ? 'max-w-md' : 'max-w-2xl'}`}
          >
            <button
              onClick={() => setPanel(null)}
              aria-label="Close dialog"
              className="absolute right-4 top-4 z-10 rounded-full border border-[#e2e6da] bg-[#faf8f2] p-2 hover:bg-[#e8f0e5]"
            >
              <X size={18} />
            </button>
            {(panel === 'login' || panel === 'signup') && (
              <div className="p-7 sm:p-10">
                <Sprout className="mb-5 text-[#214e38]" size={32} />
                <p className="eyebrow">THE GOOD STARTS HERE</p>
                <h2 className="mb-2 mt-2 text-3xl font-semibold tracking-tight">
                  {panel === 'signup' ? 'Make room for good.' : 'Welcome back.'}
                </h2>
                <p className="mb-7 text-xs leading-6 text-[#7c8374]">
                  {panel === 'signup'
                    ? 'Join a community turning surplus into sustenance.'
                    : 'Your next meaningful connection is waiting.'}
                </p>
                <form onSubmit={authenticate} className="space-y-4">
                  {panel === 'signup' && (
                    <>
                      <label className="block text-xs font-medium">
                        Your name
                        <input
                          name="name"
                          required
                          maxLength={100}
                          placeholder="Alex Morgan"
                          className={`${input} mt-2`}
                        />
                      </label>
                      <label className="block text-xs font-medium">
                        I’m joining as
                        <select name="role" className={`${input} mt-2`}>
                          <option value="donor">Food donor</option>
                          <option value="ngo">NGO partner</option>
                          <option value="volunteer">Volunteer</option>
                        </select>
                      </label>
                      <p className="text-[10px] leading-5 text-[#7c8374]">
                        NGO registration does not imply verification. Real matches require separate
                        organization review.
                      </p>
                    </>
                  )}
                  <label className="block text-xs font-medium">
                    Email address
                    <input
                      name="email"
                      type="email"
                      required
                      placeholder="you@example.com"
                      className={`${input} mt-2`}
                    />
                  </label>
                  <label className="block text-xs font-medium">
                    Password
                    <input
                      name="password"
                      type="password"
                      minLength={8}
                      required
                      placeholder="At least 8 characters"
                      className={`${input} mt-2`}
                    />
                  </label>
                  {error && (
                    <p role="alert" className="rounded-lg bg-red-50 p-3 text-xs text-red-700">
                      {error}
                    </p>
                  )}
                  <button disabled={busy} className={`${primary} w-full disabled:opacity-50`}>
                    {busy ? 'One moment…' : panel === 'signup' ? 'Create account' : 'Sign in'}
                    <ArrowUpRight size={16} />
                  </button>
                </form>
                <p className="mt-5 text-center text-xs text-[#7c8374]">
                  {panel === 'login' ? 'New to the circle?' : 'Already part of the community?'}{' '}
                  <button
                    onClick={() => show(panel === 'login' ? 'signup' : 'login')}
                    className="font-semibold text-[#214e38] underline underline-offset-4"
                  >
                    {panel === 'login' ? 'Join NOURIVA' : 'Sign in'}
                  </button>
                </p>
                <button
                  onClick={() => show('dashboard')}
                  className="mt-5 w-full text-center text-xs text-[#79816f]"
                >
                  Or explore the demo first <ArrowRight size={12} className="inline" />
                </button>
              </div>
            )}
            {panel === 'donate' && (
              <div className="p-6 sm:p-9">
                <p className="eyebrow">A SECOND CHANCE STARTS WITH YOU</p>
                <h2 className="mb-2 mt-2 text-3xl font-semibold tracking-tight">
                  Share a little extra.
                </h2>
                <p className="mb-6 text-xs text-[#79816f]">
                  Tell us about your food. We’ll help with what comes next.
                </p>
                {!user && (
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dce5d2] bg-[#eaf0e3] p-4">
                    <p className="text-xs text-[#556b48]">
                      You can preview the form. Sign in to save your donation.
                    </p>
                    <button
                      onClick={() => show('login')}
                      className="text-xs font-semibold text-[#214e38] underline"
                    >
                      Sign in / Join
                    </button>
                  </div>
                )}
                {user && user.role !== 'donor' && (
                  <p className="mb-5 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                    This account is registered as {user.role}. Only donor accounts can submit food
                    donations.
                  </p>
                )}
                <form onSubmit={donate} className="space-y-4">
                  <label className="relative flex cursor-pointer flex-col items-center rounded-xl border border-dashed border-[#aab99b] bg-[#edf1e6]/60 p-6 text-center">
                    <input
                      type="file"
                      name="photo"
                      accept="image/jpeg,image/png,image/webp"
                      className="absolute inset-0 cursor-pointer opacity-0"
                      aria-label="Upload food photograph"
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        setRecognized(false)
                        if (file) {
                          if (file.size > 5 * 1024 * 1024) {
                            setError('Choose an image smaller than 5 MB.')
                            e.target.value = ''
                            return
                          }
                          setError('')
                          setPreview(URL.createObjectURL(file))
                        }
                      }}
                    />
                    {preview ? (
                      <Image
                        src={preview}
                        alt="Your uploaded food"
                        width={160}
                        height={100}
                        className="mb-3 h-28 w-44 rounded-lg object-cover"
                      />
                    ) : (
                      <Upload size={25} className="mb-3 text-[#6f855e]" />
                    )}
                    <span className="text-xs font-medium text-[#506943]">
                      {preview ? 'Change photograph' : 'Add a photo of your food'}
                    </span>
                    <span className="mt-1 text-[10px] text-[#87907c]">
                      JPG, PNG or WebP · Up to 5 MB · Photos are public
                    </span>
                  </label>
                  {preview && (
                    <div className="rounded-xl border border-[#dce4d1] bg-white p-4">
                      <button
                        type="button"
                        className="flex items-center gap-2 text-xs font-semibold text-[#214e38]"
                        onClick={() => {
                          setRecognized(true)
                          setFoodName(foodName || 'Fresh seasonal vegetables')
                          setCategory('Produce')
                          setDescription(
                            'Fresh surplus produce, ready to be reviewed for donation.',
                          )
                        }}
                      >
                        <Sparkles size={16} /> Preview AI recognition{' '}
                        <span className="rounded bg-[#eef1e7] px-2 py-1 text-[9px] font-normal">
                          SIMULATED
                        </span>
                      </button>
                      {recognized && (
                        <div className="mt-3">
                          <p className="mb-3 text-[10px] leading-5 text-[#7e8575]">
                            This demo uses a sample suggestion—not real image analysis. Review and
                            edit all details below.
                          </p>
                          <label className="text-xs">
                            Suggested description
                            <textarea
                              value={description}
                              onChange={(e) => setDescription(e.target.value)}
                              className={`${input} mt-2`}
                              rows={2}
                            />
                          </label>
                        </div>
                      )}
                      <p className="mt-3 text-[10px] leading-5 text-[#9a7b45]">
                        Food safety cannot be certified from an image. Check handling, allergens,
                        temperature and local food-donation guidance.
                      </p>
                    </div>
                  )}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="text-xs font-medium sm:col-span-2">
                      Food name
                      <input
                        name="foodName"
                        required
                        maxLength={150}
                        value={foodName}
                        onChange={(e) => setFoodName(e.target.value)}
                        placeholder="e.g. Fresh vegetable rice"
                        className={`${input} mt-2`}
                      />
                    </label>
                    <label className="text-xs font-medium">
                      Category
                      <select
                        name="category"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className={`${input} mt-2`}
                      >
                        {['Produce', 'Prepared meals', 'Bakery', 'Pantry', 'Dairy'].map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                    </label>
                    <label className="text-xs font-medium">
                      Quantity (portions)
                      <input
                        type="number"
                        name="quantity"
                        min={1}
                        max={10000}
                        step={1}
                        required
                        placeholder="25"
                        className={`${input} mt-2`}
                      />
                    </label>
                    <label className="text-xs font-medium">
                      Prepared / packed at
                      <input
                        type="datetime-local"
                        name="preparedAt"
                        required
                        className={`${input} mt-2`}
                      />
                    </label>
                    <label className="text-xs font-medium">
                      Pickup deadline
                      <input
                        type="datetime-local"
                        name="pickupDeadline"
                        required
                        className={`${input} mt-2`}
                      />
                    </label>
                    <label className="text-xs font-medium">
                      Storage conditions
                      <select name="storage" className={`${input} mt-2`}>
                        {['Ambient', 'Refrigerated', 'Frozen', 'Hot-held'].map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                    </label>
                    <label className="text-xs font-medium">
                      Pickup location
                      <input
                        name="location"
                        required
                        maxLength={300}
                        placeholder="Address and neighborhood"
                        className={`${input} mt-2`}
                      />
                    </label>
                  </div>
                  <label className="flex items-start gap-2 text-[10px] leading-5 text-[#78816d]">
                    <input type="checkbox" required className="mt-1 accent-[#214e38]" />I have
                    checked the food’s condition and handling. I understand NOURIVA does not certify
                    food safety.
                  </label>
                  {error && (
                    <p role="alert" className="rounded-lg bg-red-50 p-3 text-xs text-red-700">
                      {error}
                    </p>
                  )}
                  <button
                    disabled={busy || !user || user.role !== 'donor'}
                    className={`${primary} w-full disabled:cursor-not-allowed disabled:opacity-45`}
                  >
                    {busy ? 'Saving your donation…' : 'Submit donation'}
                    <ArrowUpRight size={16} />
                  </button>
                  <p className="text-center text-[10px] text-[#88917d]">
                    Saved privately to your account. No automatic NGO dispatch.
                  </p>
                </form>
              </div>
            )}
            {panel === 'explore' && (
              <div className="p-6 sm:p-9">
                <p className="eyebrow">GOOD FOOD, CLOSER THAN YOU THINK</p>
                <h2 className="mb-3 mt-2 text-3xl font-semibold tracking-tight">
                  Explore donations.
                </h2>
                <p className="mb-6 text-xs leading-6 text-[#7d8574]">
                  Browse sample donations and walk through a pickup. These are illustrative
                  listings, not real available food.
                </p>
                <div className="mb-6 flex flex-wrap justify-between gap-3">
                  <div className="flex flex-wrap gap-2">
                    {['All food', 'Produce', 'Bakery', 'Prepared meals'].map((c) => (
                      <button
                        onClick={() => setFilter(c)}
                        key={c}
                        className={`rounded-full border px-3 py-2 text-[11px] ${filter === c ? 'border-[#214e38] bg-[#214e38] text-white' : 'border-[#dce3d2] text-[#67785c]'}`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                  <label className="flex items-center gap-2 rounded-lg border border-[#dce3d2] bg-white px-3">
                    <Search size={14} />
                    <input
                      aria-label="Search food"
                      placeholder="Search food…"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      className="w-36 bg-transparent py-2 text-xs outline-none"
                    />
                  </label>
                </div>
                <FoodCards />
                {filtered.length === 0 && (
                  <div className="py-12 text-center text-sm text-[#7d8574]">
                    No sample donations match. Try another category or search.
                  </div>
                )}
              </div>
            )}
            {panel === 'dashboard' && (
              <div className="grid min-h-[620px] md:grid-cols-[200px_1fr]">
                <aside className="border-b border-[#dfe5d6] bg-[#edf1e7] p-5 md:border-b-0 md:border-r">
                  <div className="mb-6 flex items-center gap-2 text-lg font-bold text-[#214e38]">
                    <Sprout size={23} /> NOURIVA.
                  </div>
                  <p className="mb-2 text-[9px] uppercase tracking-widest text-[#89957d]">
                    Workspace preview
                  </p>
                  <select
                    aria-label="Choose dashboard role"
                    value={role}
                    onChange={(e) => {
                      setRole(e.target.value)
                      setDashTab('Overview')
                    }}
                    className="mb-6 w-full rounded-lg border border-[#d3ddc8] bg-[#faf8f2] px-3 py-2 text-xs"
                  >
                    {['donor', 'ngo', 'volunteer'].map((r) => (
                      <option key={r} value={r}>
                        {r === 'ngo' ? 'NGO' : r[0].toUpperCase() + r.slice(1)} dashboard
                      </option>
                    ))}
                  </select>
                  <nav className="flex flex-wrap gap-2 md:flex-col">
                    {[
                      { name: 'Overview', icon: LayoutDashboard },
                      { name: 'Donation records', icon: History },
                      { name: 'NGO matches', icon: Users },
                      { name: 'Pickup verification', icon: ScanLine },
                    ].map((tab) => (
                      <button
                        key={tab.name}
                        onClick={() => setDashTab(tab.name)}
                        className={`flex items-center gap-2 rounded-lg px-3 py-3 text-left text-[11px] ${dashTab === tab.name ? 'bg-[#214e38] text-white' : 'text-[#6b7b5e] hover:bg-[#e1e9d8]'}`}
                      >
                        <tab.icon size={15} />
                        {tab.name}
                      </button>
                    ))}
                  </nav>
                  <div className="mt-8 border-t border-[#d7dfce] pt-5 text-[10px] leading-5 text-[#859177]">
                    {user ? (
                      <>
                        Signed in as <strong className="block text-[#4b6340]">{user.name}</strong>
                        <button
                          className="mt-3 flex items-center gap-2"
                          onClick={async () => {
                            const response = await fetch('/api/account', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ mode: 'logout' }),
                            })
                            if (response.ok) {
                              setUser(null)
                              setRecords([])
                              notify('You are signed out.')
                            } else setError('Unable to sign out. Please try again.')
                          }}
                        >
                          <LogOut size={12} /> Sign out
                        </button>
                      </>
                    ) : (
                      <>
                        <p>Explore freely. Sign in to keep your own donation history.</p>
                        <button
                          onClick={() => show('login')}
                          className="mt-3 font-semibold text-[#214e38]"
                        >
                          Sign in <ArrowRight size={12} className="inline" />
                        </button>
                      </>
                    )}
                  </div>
                </aside>
                <div className="p-6 sm:p-8">
                  <p className="eyebrow">
                    {role === 'ngo'
                      ? 'NOURISHING COMMUNITIES'
                      : role === 'volunteer'
                        ? 'GOING THE EXTRA MILE'
                        : 'YOUR CIRCLE OF GOOD'}
                  </p>
                  <h2 className="mb-2 mt-2 text-2xl font-semibold tracking-tight">
                    {dashTab === 'Overview'
                      ? `A little good, ${user?.name.split(' ')[0] ?? 'every day'}.`
                      : dashTab}
                  </h2>
                  <div className="mb-6 flex flex-wrap gap-2 text-[10px] leading-5 text-[#839076]">
                    <span className="rounded bg-[#e8eede] px-2 text-[#60724e]">DEMO WORKSPACE</span>
                    <span>
                      Matching and verification are simulated. Your saved donations are real.
                    </span>
                  </div>
                  {error && (
                    <p className="mb-4 text-xs text-red-700" role="alert">
                      {error}
                    </p>
                  )}
                  {dashTab === 'Overview' && (
                    <>
                      <div className="mb-7 grid grid-cols-3 gap-3">
                        {[
                          {
                            label:
                              role === 'donor'
                                ? 'Your donations'
                                : role === 'ngo'
                                  ? 'Sample matches'
                                  : 'Sample pickups',
                            value: role === 'donor' ? records.length : 3,
                            icon: Package,
                          },
                          { label: 'Meals delivered', value: 0, icon: Utensils },
                          { label: 'Food rescued (kg)', value: 0, icon: Leaf },
                        ].map((stat) => (
                          <div
                            key={stat.label}
                            className="rounded-xl border border-[#e0e6d8] bg-white p-4"
                          >
                            <stat.icon size={18} className="mb-4 text-[#7c926c]" />
                            <p className="text-2xl font-semibold text-[#214e38]">{stat.value}</p>
                            <p className="mt-1 text-[9px] text-[#839076]">{stat.label}</p>
                          </div>
                        ))}
                      </div>
                      <div className="mb-7 rounded-xl bg-[#e8eede] p-5">
                        <h3 className="mb-2 font-semibold">
                          {role === 'donor'
                            ? 'Your extra can make a difference.'
                            : role === 'ngo'
                              ? 'Find the right food for your community.'
                              : 'Be the connection that matters.'}
                        </h3>
                        <p className="mb-4 text-xs leading-6 text-[#768367]">
                          {role === 'donor'
                            ? 'Start a new donation or explore how the journey works.'
                            : 'Explore the demonstration flow. No real collections are dispatched.'}
                        </p>
                        <button
                          className={primary}
                          onClick={() => show(role === 'donor' ? 'donate' : 'explore')}
                        >
                          {role === 'donor' ? 'New donation' : 'Explore food'}
                          <Plus size={15} />
                        </button>
                      </div>
                      <button
                        onClick={() => setDashTab('Donation records')}
                        className="flex w-full items-center justify-between border-b border-[#e3e7da] pb-3 text-sm font-semibold"
                      >
                        Your donation records <ArrowRight size={15} />
                      </button>
                      <p className="mt-4 text-xs leading-6 text-[#849077]">
                        {records.length
                          ? `${records.length} saved donation${records.length > 1 ? 's' : ''}. View all records to see the details.`
                          : 'No donations yet. A small first step can make a big difference.'}
                      </p>
                    </>
                  )}
                  {dashTab === 'Donation records' && (
                    <>
                      {records.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-[#cedac1] p-10 text-center">
                          <Package size={35} className="mx-auto mb-4 text-[#8ba177]" />
                          <h3 className="mb-2 font-medium">Your story starts here.</h3>
                          <p className="mb-5 text-xs text-[#89947d]">
                            {user
                              ? 'Your saved donations will appear here.'
                              : 'Sign in to view your private donation records.'}
                          </p>
                          <button
                            onClick={() => show(user ? 'donate' : 'login')}
                            className={primary}
                          >
                            {user ? 'Donate food' : 'Sign in'}
                            <ArrowUpRight size={15} />
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {records.map((record) => (
                            <div
                              key={record.id}
                              className="flex items-center justify-between rounded-xl border border-[#dfe5d6] bg-white p-4"
                            >
                              <div>
                                <h3 className="text-sm font-semibold">{record.foodName}</h3>
                                <p className="mt-1 text-[10px] text-[#849077]">
                                  {record.category} · {record.quantity} portions ·{' '}
                                  {new Date(record.createdAt).toLocaleDateString()}
                                </p>
                              </div>
                              <span className="rounded-full bg-[#edf2e6] px-3 py-1 text-[10px] capitalize text-[#61794e]">
                                {record.status}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                  {dashTab === 'NGO matches' && <MatchCards />}
                  {dashTab === 'Pickup verification' && <Verification />}
                </div>
              </div>
            )}
            {panel === 'journey' && (
              <div className="p-6 sm:p-9">
                <p className="eyebrow">A LITTLE KINDNESS, IN MOTION</p>
                <h2 className="mb-2 mt-2 text-3xl font-semibold tracking-tight">
                  The journey to a better meal.
                </h2>
                <p className="mb-6 text-xs leading-6 text-[#7a8570]">
                  Interactive demonstration only. No real NGO is contacted or pickup dispatched.
                </p>
                <div className="mb-7 flex rounded-xl bg-[#eaf0e2] p-2">
                  {['Donate', 'Match', 'Deliver'].map((label, i) => (
                    <button
                      key={label}
                      onClick={() => setStage(i)}
                      className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-2 py-3 text-xs ${stage === i ? 'bg-white font-semibold text-[#214e38] shadow-sm' : 'text-[#8a967e]'}`}
                    >
                      <span className="grid h-5 w-5 place-items-center rounded-full border border-current text-[9px]">
                        {i + 1}
                      </span>
                      {label}
                    </button>
                  ))}
                </div>
                {stage === 0 && (
                  <div className="text-center">
                    <div className="mx-auto mb-6 flex h-28 w-28 items-center justify-center rounded-3xl border border-white bg-gradient-to-br from-[#f6f7ee] to-[#d4e0c7] text-[#5e7c4c] shadow-xl shadow-[#214e38]/10">
                      <Package size={55} strokeWidth={1.2} />
                    </div>
                    <h3 className="mb-3 text-xl font-semibold">A meal with more to give.</h3>
                    <p className="mx-auto mb-6 max-w-sm text-xs leading-6 text-[#7d8971]">
                      25 portions of fresh seasonal vegetables, packed and ready to share. Our
                      sample donation is ready for a nearby organization.
                    </p>
                    <button className={primary} onClick={() => setStage(1)}>
                      Find an NGO match <Sparkles size={16} />
                    </button>
                    <button
                      className="mx-auto mt-4 block text-xs text-[#6d825d] underline"
                      onClick={() => show('donate')}
                    >
                      Or create your own donation
                    </button>
                  </div>
                )}
                {stage === 1 && <MatchCards />}
                {stage >= 2 && <Verification />}
              </div>
            )}
          </div>
        </div>
      )}
      {toast && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-[70] flex w-max max-w-[90vw] -translate-x-1/2 items-center gap-3 rounded-xl border border-[#dce5d2] bg-white px-5 py-4 text-xs text-[#214e38] shadow-2xl"
        >
          <CircleCheck size={19} className="shrink-0" />
          {toast}
          <button aria-label="Dismiss notification" onClick={() => setToast('')}>
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  )
  function MatchCards() {
    return (
      <div>
        <div className="mb-5 flex items-center gap-2 text-xs text-[#71815f]">
          <Sparkles size={16} />
          <span>Suggested matches · simulated scores and distances</span>
        </div>
        <div className="space-y-3">
          {ngos.map((ngo) => (
            <div
              key={ngo.name}
              className={`rounded-xl border bg-white p-4 ${matches[ngo.name] === 'accepted' ? 'border-[#6f945b]' : 'border-[#dfe5d6]'} ${matches[ngo.name] === 'rejected' ? 'opacity-50' : ''}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#eaf0e3] text-[#6c8859]">
                    <HandHeart size={23} strokeWidth={1.4} />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold">{ngo.name}</h3>
                    <p className="mt-1 text-[10px] text-[#8b957f]">
                      Sample organization · Not a verification claim
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xl font-semibold text-[#577b42]">{ngo.score}%</p>
                  <p className="text-[9px] text-[#8b957f]">Demo match</p>
                </div>
              </div>
              <div className="my-4 flex flex-wrap gap-4 text-[10px] text-[#849177]">
                <span className="flex items-center gap-1">
                  <MapPin size={12} />
                  {ngo.distance} away
                </span>
                <span className="flex items-center gap-1">
                  <Users size={12} />
                  {ngo.capacity} capacity
                </span>
                <span className="flex items-center gap-1">
                  <Check size={12} /> Accepts produce & meals
                </span>
              </div>
              {matches[ngo.name] ? (
                <div className="flex items-center justify-between border-t border-[#edf0e6] pt-3 text-xs text-[#6f855d]">
                  <span>
                    {matches[ngo.name] === 'accepted'
                      ? 'Match accepted in demo'
                      : 'Match declined in demo'}
                  </span>
                  <button
                    onClick={() =>
                      setMatches((prev) => {
                        const next = { ...prev }
                        delete next[ngo.name]
                        return next
                      })
                    }
                    className="text-[10px] underline"
                  >
                    Undo
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setMatches((prev) => ({ ...prev, [ngo.name]: 'accepted' }))
                      notify('Demo match accepted. Continue to pickup verification.')
                    }}
                    className={`${primary} !px-4 !py-2 !text-[11px]`}
                  >
                    Accept match <Check size={13} />
                  </button>
                  <button
                    onClick={() => setMatches((prev) => ({ ...prev, [ngo.name]: 'rejected' }))}
                    className={`${secondary} !px-4 !py-2 !text-[11px]`}
                  >
                    Decline
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
        {Object.values(matches).includes('accepted') && (
          <button
            onClick={() => {
              setStage(2)
              if (panel === 'dashboard') setDashTab('Pickup verification')
            }}
            className={`${primary} mt-5 w-full`}
          >
            Continue to verification <ArrowRight size={15} />
          </button>
        )}
      </div>
    )
  }
  function Verification() {
    return (
      <div>
        <div className="rounded-xl border border-[#dfe5d6] bg-white p-6 text-center">
          <span className="inline-block rounded-full bg-[#edf2e5] px-3 py-1.5 text-[10px] font-medium text-[#6c855b]">
            {verification === 0
              ? 'Awaiting pickup'
              : verification === 1
                ? 'Pickup verified · In transit'
                : 'Delivery verified · Complete'}
          </span>
          <div className="mx-auto my-6 flex h-36 w-36 items-center justify-center rounded-2xl border-2 border-dashed border-[#87a36e] bg-[#f3f6ec]">
            <ScanLine size={94} strokeWidth={1} className="text-[#214e38]" />
          </div>
          <h3 className="text-lg font-semibold">
            {verification === 2
              ? 'A good meal found its way.'
              : verification === 1
                ? 'One last meaningful connection.'
                : 'Every handoff, accounted for.'}
          </h3>
          <p className="mx-auto my-3 max-w-sm text-xs leading-6 text-[#859177]">
            {verification === 2
              ? 'Both stages have been completed in this demonstration. No real delivery has been verified.'
              : 'This is a simulated scan interface, not a scannable QR code. Use the button below to explore the verification stages.'}
          </p>
          <div className="my-6 flex justify-center gap-5 text-[10px] text-[#839076]">
            <span className={verification >= 1 ? 'font-semibold text-[#214e38]' : ''}>
              1. Pickup {verification >= 1 && <Check size={12} className="inline" />}
            </span>
            <ArrowRight size={14} />
            <span className={verification >= 2 ? 'font-semibold text-[#214e38]' : ''}>
              2. Delivery {verification >= 2 && <Check size={12} className="inline" />}
            </span>
          </div>
          {verification < 2 ? (
            <button
              className={primary}
              onClick={() => {
                setVerification(verification + 1)
                notify(
                  verification === 0
                    ? 'Demo pickup verified.'
                    : 'Demo delivery verified. Thank you for going the extra mile.',
                )
              }}
            >
              <ScanLine size={16} /> Simulate {verification === 0 ? 'pickup' : 'delivery'} scan
            </button>
          ) : (
            <button className={secondary} onClick={() => setVerification(0)}>
              Restart demonstration
            </button>
          )}
        </div>
        <p className="mt-4 text-center text-[10px] text-[#8b957f]">
          Demo reference: NOU-025 · Not valid for real pickup or delivery
        </p>
      </div>
    )
  }
}
