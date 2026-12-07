/**
 * 首屏 3D 陶瓷×炭黑×珊瑚红艺术雕塑舞台（严格对齐 frontend/DESIGN.md v2.0.0 §3）
 *
 * 美术馆级光影打磨：
 * 1. 全站仅创建 1 个 WebGL `<Canvas>`，收纳在 Hero 右侧 `16px` 圆角 `#f5f0e8` 艺术展柜内；
 * 2. 材质严格三元收敛：暖米白哑光陶瓷（`#efe9de`, `roughness: 0.65`）+ 同心车削凹槽高光 +
 *    深炭黑阳极氧化金属双环（`#181715`, `metalness: 0.8`）+ 陶土珊瑚红核心（`#cc785c`）；
 * 3. 底部补全暖调 `ContactShadows` 接触投影，让器物真实“落地”在暖光展台上而非悬空；
 * 4. 去除画框内多余文字标注，仅保留右下角 32px 暂停圆钮与悬停时的 `DRAG TO ROTATE` 轻胶囊。
 */
"use client"

import { useEffect, useRef, useState } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import { ContactShadows } from "@react-three/drei"
import * as THREE from "three"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { StaticSculptureFallback } from "./static-sculpture-fallback"

gsap.registerPlugin(ScrollTrigger)

interface SculptureState {
  scrollProgress: number
  dragRotX: number
  dragRotY: number
  targetDragRotX: number
  targetDragRotY: number
  paused: boolean
  dragging: boolean
}

function CeramicCharcoalSculpture({
  stateRef,
}: {
  stateRef: React.MutableRefObject<SculptureState>
}) {
  const rootRef = useRef<THREE.Group | null>(null)
  const topDiscRef = useRef<THREE.Group | null>(null)
  const botDiscRef = useRef<THREE.Group | null>(null)
  const innerRingRef = useRef<THREE.Mesh | null>(null)
  const tiltedRingRef = useRef<THREE.Group | null>(null)
  const coreRef = useRef<THREE.Mesh | null>(null)
  const idleAngle = useRef(0)

  useFrame((_, delta) => {
    const st = stateRef.current
    const dt = Math.min(delta, 0.05)

    st.dragRotX = THREE.MathUtils.lerp(st.dragRotX, st.targetDragRotX, dt * 7)
    st.dragRotY = THREE.MathUtils.lerp(st.dragRotY, st.targetDragRotY, dt * 7)

    if (!st.paused && !st.dragging) {
      idleAngle.current += dt * 0.28
    }

    const p = st.scrollProgress
    if (topDiscRef.current) {
      topDiscRef.current.position.y = 0.66 + p * 0.42
    }
    if (botDiscRef.current) {
      botDiscRef.current.position.y = -0.66 - p * 0.42
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.z = -idleAngle.current * 0.5
    }
    if (tiltedRingRef.current) {
      tiltedRingRef.current.rotation.z = idleAngle.current * 0.85 + p * 1.2
    }
    if (coreRef.current) {
      coreRef.current.scale.setScalar(1 + p * 0.12)
    }
    if (rootRef.current) {
      rootRef.current.rotation.x = THREE.MathUtils.clamp(
        0.26 + st.dragRotX,
        -0.8,
        0.8
      )
      rootRef.current.rotation.y = -0.35 + idleAngle.current + st.dragRotY
    }
  })

  return (
    <group ref={rootRef} position={[0, 0.14, 0]}>
      {/* 上层暖米白哑光陶瓷盖体 + 同心车削凹槽 */}
      <group ref={topDiscRef} position={[0, 0.66, 0]}>
        <mesh>
          <cylinderGeometry args={[1.16, 1.24, 0.4, 56]} />
          <meshStandardMaterial
            color="#efe9de"
            roughness={0.65}
            metalness={0.04}
          />
        </mesh>
        <mesh position={[0, 0.205, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.78, 0.022, 16, 64]} />
          <meshStandardMaterial
            color="#d8cfc2"
            roughness={0.55}
            metalness={0.08}
          />
        </mesh>
        <mesh position={[0, 0.205, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.42, 0.016, 16, 48]} />
          <meshStandardMaterial
            color="#181715"
            roughness={0.3}
            metalness={0.75}
          />
        </mesh>
      </group>

      {/* 下层暖米白哑光陶瓷基座 + 边缘车削槽 */}
      <group ref={botDiscRef} position={[0, -0.66, 0]}>
        <mesh>
          <cylinderGeometry args={[1.24, 1.14, 0.4, 56]} />
          <meshStandardMaterial
            color="#e5ddd0"
            roughness={0.7}
            metalness={0.04}
          />
        </mesh>
        <mesh position={[0, -0.205, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.88, 0.02, 16, 64]} />
          <meshStandardMaterial
            color="#cfc6b9"
            roughness={0.6}
            metalness={0.08}
          />
        </mesh>
      </group>

      {/* 深炭黑阳极氧化金属中环 */}
      <mesh ref={innerRingRef} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.04, 0.082, 24, 72]} />
        <meshStandardMaterial
          color="#181715"
          metalness={0.8}
          roughness={0.25}
        />
      </mesh>

      {/* 深炭黑倾斜外轨环 + 陶土珊瑚红轨迹节点 */}
      <group ref={tiltedRingRef} rotation={[Math.PI / 2.6, 0.4, 0]}>
        <mesh>
          <torusGeometry args={[1.44, 0.042, 20, 80]} />
          <meshStandardMaterial
            color="#181715"
            metalness={0.8}
            roughness={0.25}
          />
        </mesh>
        <mesh position={[1.44, 0, 0]}>
          <sphereGeometry args={[0.11, 24, 24]} />
          <meshStandardMaterial
            color="#cc785c"
            roughness={0.26}
            metalness={0.18}
          />
        </mesh>
      </group>

      {/* 唯一彩色核心焦点：陶土珊瑚红球体 */}
      <mesh ref={coreRef}>
        <sphereGeometry args={[0.45, 36, 36]} />
        <meshStandardMaterial
          color="#cc785c"
          roughness={0.26}
          metalness={0.18}
        />
      </mesh>
    </group>
  )
}

export default function SculptureScene() {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const dragOriginRef = useRef<{ x: number; y: number } | null>(null)
  const [eligible, setEligible] = useState(false)
  const [inView, setInView] = useState(true)
  const [paused, setPaused] = useState(false)
  const [hint, setHint] = useState({
    show: false,
    x: 0,
    y: 0,
    dragging: false,
  })

  const stateRef = useRef<SculptureState>({
    scrollProgress: 0,
    dragRotX: 0,
    dragRotY: 0,
    targetDragRotX: 0,
    targetDragRotY: 0,
    paused: false,
    dragging: false,
  })

  useEffect(() => {
    function evaluate() {
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches
      const desktop = window.innerWidth >= 1024
      if (reduced || !desktop) {
        setEligible(false)
        return
      }
      try {
        const probe = document.createElement("canvas")
        setEligible(
          Boolean(probe.getContext("webgl2") || probe.getContext("webgl"))
        )
      } catch {
        setEligible(false)
      }
    }

    evaluate()
    window.addEventListener("resize", evaluate)
    return () => window.removeEventListener("resize", evaluate)
  }, [])

  useEffect(() => {
    const el = containerRef.current
    if (!eligible || !el) return
    const observer = new IntersectionObserver(
      (entries) => {
        setInView(entries[0]?.isIntersecting ?? false)
      },
      { threshold: 0.05 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [eligible])

  useEffect(() => {
    const el = containerRef.current
    if (!eligible || !el) return
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: el,
        start: "top top",
        end: "bottom top",
        scrub: true,
        onUpdate: (self) => {
          stateRef.current.scrollProgress = self.progress
        },
      })
    })
    return () => ctx.revert()
  }, [eligible])

  useEffect(() => {
    if (!eligible) return
    function onPointerMove(e: PointerEvent) {
      if (!stateRef.current.dragging || !dragOriginRef.current) return
      const dx = e.clientX - dragOriginRef.current.x
      const dy = e.clientY - dragOriginRef.current.y
      dragOriginRef.current = { x: e.clientX, y: e.clientY }
      stateRef.current.targetDragRotY += dx * 0.009
      stateRef.current.targetDragRotX = THREE.MathUtils.clamp(
        stateRef.current.targetDragRotX + dy * 0.007,
        -0.8,
        0.8
      )
      setHint({ show: true, x: e.clientX, y: e.clientY, dragging: true })
    }
    function onPointerUp() {
      if (!stateRef.current.dragging) return
      stateRef.current.dragging = false
      dragOriginRef.current = null
      setHint((prev) => ({ ...prev, dragging: false }))
    }
    window.addEventListener("pointermove", onPointerMove, { passive: true })
    window.addEventListener("pointerup", onPointerUp)
    window.addEventListener("pointercancel", onPointerUp)
    return () => {
      window.removeEventListener("pointermove", onPointerMove)
      window.removeEventListener("pointerup", onPointerUp)
      window.removeEventListener("pointercancel", onPointerUp)
    }
  }, [eligible])

  if (!eligible) {
    return <StaticSculptureFallback />
  }

  function togglePause(e: React.MouseEvent) {
    e.stopPropagation()
    setPaused((prev) => {
      const next = !prev
      stateRef.current.paused = next
      return next
    })
  }

  return (
    <>
      <div
        ref={containerRef}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") {
            setHint({
              show: true,
              x: e.clientX,
              y: e.clientY,
              dragging: false,
            })
          }
        }}
        onPointerMove={(e) => {
          if (e.pointerType === "mouse" && !stateRef.current.dragging) {
            setHint({
              show: true,
              x: e.clientX,
              y: e.clientY,
              dragging: false,
            })
          }
        }}
        onPointerLeave={() => {
          if (!stateRef.current.dragging) {
            setHint((prev) => ({ ...prev, show: false }))
          }
        }}
        onPointerDown={(e) => {
          if (e.button !== 0) return
          stateRef.current.dragging = true
          dragOriginRef.current = { x: e.clientX, y: e.clientY }
          setHint({ show: true, x: e.clientX, y: e.clientY, dragging: true })
        }}
        className="relative h-[450px] w-full rounded-[16px] bg-[#f5f0e8] border border-[#e6dfd8] overflow-hidden cursor-grab active:cursor-grabbing select-none"
        aria-label="交互式 3D 陶瓷与炭黑金属雕塑"
      >
        <Canvas
          dpr={[1, 2]}
          frameloop={inView ? "always" : "never"}
          camera={{ position: [0, 0.35, 6.4], fov: 32 }}
          gl={{
            alpha: true,
            antialias: true,
            powerPreference: "high-performance",
          }}
        >
          {/* 柔和暖调棚拍环境光 */}
          <ambientLight intensity={1.08} color="#faf9f5" />
          <directionalLight
            position={[5, 7, 6]}
            intensity={2.05}
            color="#fff9f0"
          />
          <directionalLight
            position={[-5, 2, 4]}
            intensity={0.85}
            color="#efe9de"
          />
          <pointLight
            position={[1.8, -1.4, 2.5]}
            intensity={1.1}
            color="#cc785c"
          />
          <CeramicCharcoalSculpture stateRef={stateRef} />
          {/* 暖灰接触投影，让雕塑真实“落地”在展台上 */}
          <ContactShadows
            position={[0, -1.62, 0]}
            opacity={0.38}
            scale={5.4}
            blur={2.4}
            far={3.6}
            color="#7a7266"
          />
        </Canvas>

        {/* 美术馆级留白：仅保留右下角 32px 暂停圆钮 */}
        <button
          type="button"
          onClick={togglePause}
          aria-label={paused ? "继续 3D 旋转" : "暂停 3D 旋转"}
          title={paused ? "继续 3D 旋转" : "暂停 3D 旋转"}
          className="press-btn absolute right-4 bottom-4 h-8 w-8 rounded-full border border-[#e6dfd8] bg-[#faf9f5]/90 text-[#141413] hover:border-[#cc785c] hover:text-[#cc785c] grid place-items-center"
        >
          {paused ? (
            <svg width="10" height="10" viewBox="0 0 12 12" fill="currentColor">
              <path d="M3 2.2L10 6L3 9.8V2.2Z" />
            </svg>
          ) : (
            <svg width="10" height="10" viewBox="0 0 12 12" fill="currentColor">
              <rect x="2.5" y="2.2" width="2.4" height="7.6" rx="0.6" />
              <rect x="7.1" y="2.2" width="2.4" height="7.6" rx="0.6" />
            </svg>
          )}
        </button>
      </div>

      {/* 保留系统原生鼠标光标，悬停时浮现轻盈珊瑚红胶囊 */}
      {hint.show && (
        <div
          className="fixed top-0 left-0 z-50 pointer-events-none select-none rounded-full bg-[#cc785c] text-white px-3 py-1 caption-upper shadow-sm"
          style={{
            transform: `translate3d(${hint.x + 16}px, ${hint.y + 16}px, 0)`,
          }}
        >
          {hint.dragging ? "ROTATING" : "DRAG TO ROTATE"}
        </div>
      )}
    </>
  )
}
