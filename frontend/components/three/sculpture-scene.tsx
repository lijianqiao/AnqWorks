/**
 * 首屏 3D「Alt + Space 机械键帽与悬浮指令条」微缩桌面装置（对齐 DESIGN.md v2.0.0）
 *
 * 设计理念与交互流程：
 * 1. 直接将开发者代表作基因（ZephBar `Alt + Space` 原生桌面启动器）转化为可把玩的工业硬件装置；
 * 2. 严格遵循三元材质：
 *    - 定制双键客制化底座：暖米白哑光陶瓷（`#efe9de`, `roughness: 0.65`）+ 炭黑定位板；
 *    - 左键（`1.25u Alt`）：深炭黑阳极氧化键帽（`#181715`）+ 奶油白几何刻线；
 *    - 右键（`2.25u Space`）：陶土珊瑚红磨砂键帽（`#cc785c`）+ 盲打定位凸起条；
 *    - 上方悬浮：微缩炭黑液态指令条（带珊瑚红焦点圆点与检索光条）；
 * 3. 三重真实物理联动：
 *    - 点击画框（非拖拽）或按下真实键盘 `Alt`：触发双键机械轴阻尼下压回弹，并同步唤醒上方悬浮指令条；
 *    - 鼠标按住拖拽：360° 阻尼旋转观察键帽轴体与悬浮层次；
 *    - 向下滚动首屏（GSAP ScrollTrigger）：平滑按压键帽并将悬浮指令条向上展开。
 */
"use client"

import { useEffect, useRef, useState } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import { ContactShadows, RoundedBox } from "@react-three/drei"
import * as THREE from "three"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { StaticSculptureFallback } from "./static-sculpture-fallback"

gsap.registerPlugin(ScrollTrigger)

interface MacroPadState {
  scrollProgress: number
  dragRotX: number
  dragRotY: number
  targetDragRotX: number
  targetDragRotY: number
  paused: boolean
  dragging: boolean
  pulseUntil: number
  altHeld: boolean
}

function AltSpaceMacroPad({
  stateRef,
}: {
  stateRef: React.MutableRefObject<MacroPadState>
}) {
  const rootRef = useRef<THREE.Group | null>(null)
  const altKeyRef = useRef<THREE.Group | null>(null)
  const spaceKeyRef = useRef<THREE.Group | null>(null)
  const islandRef = useRef<THREE.Group | null>(null)
  const resultPillRef = useRef<THREE.Group | null>(null)
  const pulseDotRef = useRef<THREE.Mesh | null>(null)

  const elapsedTime = useRef(0)
  const idleAngle = useRef(0)
  const nextAutoPulse = useRef(2.4)
  const altTravel = useRef(0)
  const spaceTravel = useRef(0)
  const islandAwake = useRef(0)

  useFrame((_state, delta) => {
    const st = stateRef.current
    const dt = Math.min(delta, 0.05)
    elapsedTime.current += dt
    const now = elapsedTime.current

    st.dragRotX = THREE.MathUtils.lerp(st.dragRotX, st.targetDragRotX, dt * 7.5)
    st.dragRotY = THREE.MathUtils.lerp(st.dragRotY, st.targetDragRotY, dt * 7.5)

    if (!st.paused && !st.dragging) {
      idleAngle.current += dt * 0.24
      // 闲置时每 4.6 秒轻轻自动演示一次 Alt + Space 唤醒脉冲
      if (now > nextAutoPulse.current) {
        st.pulseUntil = performance.now() + 620
        nextAutoPulse.current = now + 4.6
      }
    }

    const nowMs = performance.now()
    const isPulsing = nowMs < st.pulseUntil
    const scrollPress = Math.min(1, st.scrollProgress * 1.6)

    const targetAlt =
      st.altHeld || isPulsing ? 1 : scrollPress > 0.15 ? scrollPress * 0.85 : 0
    // Space 键比 Alt 晚 ~40ms 落下，模拟真实组合键手感
    const spaceDelayOk = st.pulseUntil - nowMs < 575
    const targetSpace =
      (isPulsing && spaceDelayOk) || scrollPress > 0.22
        ? Math.max(isPulsing ? 1 : 0, scrollPress)
        : 0

    altTravel.current = THREE.MathUtils.lerp(
      altTravel.current,
      targetAlt,
      dt * 18
    )
    spaceTravel.current = THREE.MathUtils.lerp(
      spaceTravel.current,
      targetSpace,
      dt * 16
    )

    const targetAwake = Math.max(
      isPulsing || st.altHeld ? 1 : 0,
      scrollPress
    )
    islandAwake.current = THREE.MathUtils.lerp(
      islandAwake.current,
      targetAwake,
      dt * 10
    )

    if (altKeyRef.current) {
      altKeyRef.current.position.y = 0.28 - altTravel.current * 0.14
    }
    if (spaceKeyRef.current) {
      spaceKeyRef.current.position.y = 0.28 - spaceTravel.current * 0.15
    }
    if (islandRef.current) {
      const floatBob = Math.sin(now * 2.1) * 0.03
      islandRef.current.position.y =
        0.98 + floatBob + islandAwake.current * 0.22
      const s = 0.96 + islandAwake.current * 0.07
      islandRef.current.scale.setScalar(s)
    }
    if (resultPillRef.current) {
      resultPillRef.current.scale.x = 0.78 + islandAwake.current * 0.28
    }
    if (pulseDotRef.current) {
      pulseDotRef.current.scale.setScalar(1 + islandAwake.current * 0.28)
    }

    if (rootRef.current) {
      const swayY = Math.sin(idleAngle.current) * 0.26
      rootRef.current.rotation.x = THREE.MathUtils.clamp(
        0.34 + st.dragRotX,
        -0.75,
        0.85
      )
      rootRef.current.rotation.y = -0.32 + swayY + st.dragRotY
    }
  })

  return (
    <group ref={rootRef} position={[0, -0.18, 0]}>
      {/* ================= 1. 客制化暖米白哑光陶瓷机械键盘底座 ================= */}
      <group position={[0, -0.14, 0]}>
        <RoundedBox args={[3.06, 0.42, 1.66]} radius={0.13} smoothness={5}>
          <meshStandardMaterial
            color="#efe9de"
            roughness={0.65}
            metalness={0.04}
          />
        </RoundedBox>

        {/* 底座台阶倒角边框 */}
        <RoundedBox
          args={[2.76, 0.08, 1.36]}
          radius={0.08}
          smoothness={4}
          position={[0, 0.2, 0]}
        >
          <meshStandardMaterial
            color="#dfd7ca"
            roughness={0.62}
            metalness={0.05}
          />
        </RoundedBox>

        {/* 深炭黑阳极氧化金属定位板 (Switch Plate) */}
        <RoundedBox
          args={[2.62, 0.06, 1.22]}
          radius={0.06}
          smoothness={4}
          position={[0, 0.22, 0]}
        >
          <meshStandardMaterial
            color="#181715"
            metalness={0.78}
            roughness={0.28}
          />
        </RoundedBox>

        {/* 四角精密金属内六角螺钉 */}
        {[
          [-1.34, -0.66],
          [1.34, -0.66],
          [-1.34, 0.66],
          [1.34, 0.66],
        ].map(([sx, sz]) => (
          <mesh key={`${sx}-${sz}`} position={[sx, 0.215, sz]}>
            <cylinderGeometry args={[0.045, 0.045, 0.03, 16]} />
            <meshStandardMaterial
              color="#8e8b82"
              metalness={0.82}
              roughness={0.25}
            />
          </mesh>
        ))}

        {/* 机械轴体裸露轴心（下压时隐约可见） */}
        <mesh position={[-0.78, 0.29, 0]}>
          <boxGeometry args={[0.26, 0.14, 0.26]} />
          <meshStandardMaterial
            color="#cc785c"
            roughness={0.35}
            metalness={0.15}
          />
        </mesh>
        <mesh position={[0.46, 0.29, 0]}>
          <boxGeometry args={[0.28, 0.14, 0.26]} />
          <meshStandardMaterial
            color="#efe9de"
            roughness={0.45}
            metalness={0.1}
          />
        </mesh>
      </group>

      {/* ================= 2. 左键：1.25u 深炭黑阳极氧化 Alt 键帽 ================= */}
      <group ref={altKeyRef} position={[-0.78, 0.28, 0]}>
        {/* 键帽裙边 */}
        <RoundedBox args={[0.88, 0.28, 0.92]} radius={0.07} smoothness={4}>
          <meshStandardMaterial
            color="#181715"
            metalness={0.55}
            roughness={0.32}
          />
        </RoundedBox>
        {/* 键帽指腹顶面（微缩收梯形） */}
        <RoundedBox
          args={[0.72, 0.1, 0.74]}
          radius={0.05}
          smoothness={4}
          position={[0, 0.13, -0.01]}
        >
          <meshStandardMaterial
            color="#22201d"
            metalness={0.5}
            roughness={0.28}
          />
        </RoundedBox>
        {/* 键面 Alt 几何折线图例（Option / Alt 符号） */}
        <RoundedBox
          args={[0.16, 0.018, 0.04]}
          radius={0.01}
          position={[-0.14, 0.185, 0.14]}
        >
          <meshStandardMaterial color="#faf9f5" roughness={0.4} />
        </RoundedBox>
        <RoundedBox
          args={[0.18, 0.018, 0.04]}
          radius={0.01}
          position={[0.02, 0.185, 0.05]}
          rotation={[0, 0.62, 0]}
        >
          <meshStandardMaterial color="#faf9f5" roughness={0.4} />
        </RoundedBox>
        <RoundedBox
          args={[0.16, 0.018, 0.04]}
          radius={0.01}
          position={[0.16, 0.185, -0.04]}
        >
          <meshStandardMaterial color="#faf9f5" roughness={0.4} />
        </RoundedBox>
        <RoundedBox
          args={[0.14, 0.018, 0.038]}
          radius={0.01}
          position={[0.17, 0.185, 0.14]}
        >
          <meshStandardMaterial color="#cc785c" roughness={0.35} />
        </RoundedBox>
      </group>

      {/* ================= 3. 右键：2.25u 陶土珊瑚红 Space 空格键帽 ================= */}
      <group ref={spaceKeyRef} position={[0.46, 0.28, 0]}>
        <RoundedBox args={[1.44, 0.28, 0.92]} radius={0.07} smoothness={4}>
          <meshStandardMaterial
            color="#cc785c"
            roughness={0.32}
            metalness={0.14}
          />
        </RoundedBox>
        <RoundedBox
          args={[1.26, 0.1, 0.74]}
          radius={0.05}
          smoothness={4}
          position={[0, 0.13, -0.01]}
        >
          <meshStandardMaterial
            color="#d48165"
            roughness={0.28}
            metalness={0.12}
          />
        </RoundedBox>
        {/* 经典空格盲打定位微凸横条 */}
        <RoundedBox
          args={[0.42, 0.024, 0.048]}
          radius={0.02}
          position={[0, 0.186, 0.16]}
        >
          <meshStandardMaterial color="#faf9f5" roughness={0.35} />
        </RoundedBox>
      </group>

      {/* ================= 4. 上方悬浮：ZephBar 液态炭黑灵动指令条 ================= */}
      <group ref={islandRef} position={[0, 0.98, -0.1]}>
        {/* 悬浮指令条主体 */}
        <RoundedBox args={[2.56, 0.44, 0.14]} radius={0.16} smoothness={5}>
          <meshStandardMaterial
            color="#181715"
            metalness={0.72}
            roughness={0.22}
          />
        </RoundedBox>

        {/* 左侧珊瑚红搜索脉冲圆点 */}
        <mesh ref={pulseDotRef} position={[-0.98, 0, 0.08]}>
          <sphereGeometry args={[0.075, 24, 24]} />
          <meshStandardMaterial
            color="#cc785c"
            roughness={0.25}
            metalness={0.15}
          />
        </mesh>

        {/* 奶油白搜索输入模拟光条 */}
        <group ref={resultPillRef} position={[-0.32, 0.04, 0.078]}>
          <RoundedBox args={[0.92, 0.07, 0.03]} radius={0.03}>
            <meshStandardMaterial color="#faf9f5" roughness={0.35} />
          </RoundedBox>
        </group>
        <RoundedBox
          args={[0.56, 0.045, 0.025]}
          radius={0.02}
          position={[-0.5, -0.075, 0.078]}
        >
          <meshStandardMaterial color="#8e8b82" roughness={0.45} />
        </RoundedBox>

        {/* 右侧延迟徽章胶囊 */}
        <RoundedBox
          args={[0.44, 0.18, 0.03]}
          radius={0.07}
          position={[0.88, 0, 0.078]}
        >
          <meshStandardMaterial color="#efe9de" roughness={0.5} />
        </RoundedBox>
      </group>
    </group>
  )
}

export default function SculptureScene() {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const dragOriginRef = useRef<{ x: number; y: number } | null>(null)
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null)
  const [eligible, setEligible] = useState(false)
  const [inView, setInView] = useState(true)
  const [paused, setPaused] = useState(false)
  const [hint, setHint] = useState({
    show: false,
    x: 0,
    y: 0,
    dragging: false,
  })

  const stateRef = useRef<MacroPadState>({
    scrollProgress: 0,
    dragRotX: 0,
    dragRotY: 0,
    targetDragRotX: 0,
    targetDragRotY: 0,
    paused: false,
    dragging: false,
    pulseUntil: 0,
    altHeld: false,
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

  // 支持真实键盘按下 Alt 键时实时同步下压 3D Alt 键帽（不劫持任何浏览器快捷键）
  useEffect(() => {
    if (!eligible) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Alt") {
        stateRef.current.altHeld = true
      }
    }
    function onKeyUp(e: KeyboardEvent) {
      if (e.key === "Alt") {
        stateRef.current.altHeld = false
      }
    }
    function onBlur() {
      stateRef.current.altHeld = false
    }
    window.addEventListener("keydown", onKeyDown)
    window.addEventListener("keyup", onKeyUp)
    window.addEventListener("blur", onBlur)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
      window.removeEventListener("keyup", onKeyUp)
      window.removeEventListener("blur", onBlur)
    }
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
        -0.75,
        0.75
      )
      setHint({ show: true, x: e.clientX, y: e.clientY, dragging: true })
    }
    function onPointerUp(e: PointerEvent) {
      if (!stateRef.current.dragging) return
      stateRef.current.dragging = false
      // 若位移极小则视为一次轻点，触发 Alt + Space 机械按压回弹动画
      if (pointerDownPosRef.current) {
        const dist = Math.hypot(
          e.clientX - pointerDownPosRef.current.x,
          e.clientY - pointerDownPosRef.current.y
        )
        if (dist < 6) {
          stateRef.current.pulseUntil = performance.now() + 650
        }
      }
      dragOriginRef.current = null
      pointerDownPosRef.current = null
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
          pointerDownPosRef.current = { x: e.clientX, y: e.clientY }
          setHint({ show: true, x: e.clientX, y: e.clientY, dragging: true })
        }}
        className="relative h-[450px] w-full rounded-[16px] bg-[#f5f0e8] border border-[#e6dfd8] overflow-hidden cursor-grab active:cursor-grabbing select-none"
        aria-label="交互式 3D Alt + Space 机械键盘与悬浮指令条装置（点击可按压键帽，拖拽可旋转）"
      >
        <Canvas
          dpr={[1, 2]}
          frameloop={inView ? "always" : "never"}
          camera={{ position: [0, 0.65, 5.8], fov: 32 }}
          gl={{
            alpha: true,
            antialias: true,
            powerPreference: "high-performance",
          }}
        >
          <ambientLight intensity={1.12} color="#faf9f5" />
          <directionalLight
            position={[5, 8, 6]}
            intensity={2.1}
            color="#fff9f0"
          />
          <directionalLight
            position={[-5, 3, 4]}
            intensity={0.9}
            color="#efe9de"
          />
          <pointLight
            position={[1.6, -1.0, 2.8]}
            intensity={1.0}
            color="#cc785c"
          />
          <AltSpaceMacroPad stateRef={stateRef} />
          <ContactShadows
            position={[0, -0.78, 0]}
            opacity={0.4}
            scale={5.4}
            blur={2.2}
            far={3.2}
            color="#7a7266"
          />
        </Canvas>

        {/* 右下角 32px 暂停圆钮 */}
        <button
          type="button"
          onClick={togglePause}
          aria-label={paused ? "继续 3D 动态演示" : "暂停 3D 动态演示"}
          title={paused ? "继续 3D 动态演示" : "暂停 3D 动态演示"}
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

      {/* 悬停轻提示胶囊（保留原生鼠标指针） */}
      {hint.show && (
        <div
          className="fixed top-0 left-0 z-50 pointer-events-none select-none rounded-full bg-[#cc785c] text-white px-3 py-1 caption-upper shadow-sm"
          style={{
            transform: `translate3d(${hint.x + 16}px, ${hint.y + 16}px, 0)`,
          }}
        >
          {hint.dragging ? "ROTATING" : "CLICK · ALT + SPACE"}
        </div>
      )}
    </>
  )
}
