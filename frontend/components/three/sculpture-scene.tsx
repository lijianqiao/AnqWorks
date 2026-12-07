/**
 * E1 滚动驱动 3D 运镜与精密硬件拆解（SculptureScene）
 *
 * 实现流程：
 * 1. 全站仅创建 1 个全屏透明 WebGL `<Canvas>`（`dpr={[1, 2]}`），严格只在桌面端（>=1024px）
 *    且未开启 `prefers-reduced-motion` 时挂载；
 * 2. 使用 GSAP ScrollTrigger（`scrub: true`）监听 `#hero` 到 `#choreo` 的滚动进度 `progress ∈ [0, 1]`：
 *    - `progress = 0`（Hero）：精密工业模块位于画面右侧，紧密封合展示森林绿阳极氧化外壳；
 *    - `progress → 1`（Choreo）：相机与模型平滑横移至画面左侧并沿 X/Y/Z 轴分层拆解，完整露出橘红核心；
 *    - 滚动离开 `#choreo` 后平滑淡出并把 `<Canvas frameloop>` 切为 `"never"`，杜绝下方页面 GPU 空转；
 * 3. 保留系统原生鼠标光标；悬停在 3D 交互区时在光标旁浮现 `#E1F45B` `DRAG TO ROTATE` 轻量胶囊，
 *    支持按住拖拽带阻尼旋转，并在右下角提供 32px 暂停/继续旋转按钮。
 */
"use client"

import { useEffect, useRef, useState } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import { RoundedBox } from "@react-three/drei"
import * as THREE from "three"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"

gsap.registerPlugin(ScrollTrigger)

interface ChoreoState {
  progress: number
  dragRotX: number
  dragRotY: number
  targetDragRotX: number
  targetDragRotY: number
  paused: boolean
  hovering: boolean
  dragging: boolean
}

function MachinedSculpture({
  stateRef,
}: {
  stateRef: React.MutableRefObject<ChoreoState>
}) {
  const rootRef = useRef<THREE.Group | null>(null)
  const topCapRef = useRef<THREE.Group | null>(null)
  const bottomCapRef = useRef<THREE.Group | null>(null)
  const leftWingRef = useRef<THREE.Group | null>(null)
  const rightWingRef = useRef<THREE.Group | null>(null)
  const coreRef = useRef<THREE.Group | null>(null)
  const ringRef = useRef<THREE.Mesh | null>(null)
  const idleAngle = useRef(0)

  useFrame((_, delta) => {
    const st = stateRef.current
    const dt = Math.min(delta, 0.05)

    // 阻尼平滑拖拽角度
    st.dragRotX = THREE.MathUtils.lerp(st.dragRotX, st.targetDragRotX, dt * 7)
    st.dragRotY = THREE.MathUtils.lerp(st.dragRotY, st.targetDragRotY, dt * 7)

    if (!st.paused && !st.dragging) {
      idleAngle.current += dt * 0.32
    }

    const p = st.progress
    // 平滑 S 曲线让首屏与拆解区都稳定停泊
    const eased = p * p * (3 - 2 * p)

    if (rootRef.current) {
      // Hero 位于右侧 (+2.3)，Choreo 平滑运镜至左侧 (-2.35)，保持垂直居中偏上避让底部索引条
      const targetX = THREE.MathUtils.lerp(2.3, -2.35, eased)
      const targetY = THREE.MathUtils.lerp(0.22, -0.1, eased)
      rootRef.current.position.x = THREE.MathUtils.lerp(
        rootRef.current.position.x,
        targetX,
        dt * 10
      )
      rootRef.current.position.y = THREE.MathUtils.lerp(
        rootRef.current.position.y,
        targetY,
        dt * 10
      )

      const baseRotY = idleAngle.current + eased * 1.15 + st.dragRotY
      const baseRotX = 0.34 + eased * 0.16 + st.dragRotX
      rootRef.current.rotation.y = baseRotY
      rootRef.current.rotation.x = THREE.MathUtils.clamp(baseRotX, -0.75, 1.05)
      rootRef.current.rotation.z = -0.14 + eased * 0.08
    }

    // 分层沿三轴精密拆解（完全露出 #FF5A1E 橘红机械核心）
    const explode = eased
    if (topCapRef.current) {
      topCapRef.current.position.y = 0.62 + explode * 0.78
      topCapRef.current.rotation.y = explode * 0.18
    }
    if (bottomCapRef.current) {
      bottomCapRef.current.position.y = -0.62 - explode * 0.78
      bottomCapRef.current.rotation.y = -explode * 0.18
    }
    if (leftWingRef.current) {
      leftWingRef.current.position.x = -0.74 - explode * 0.68
      leftWingRef.current.position.z = explode * 0.25
    }
    if (rightWingRef.current) {
      rightWingRef.current.position.x = 0.74 + explode * 0.68
      rightWingRef.current.position.z = -explode * 0.25
    }
    if (coreRef.current) {
      const s = 1 + explode * 0.16
      coreRef.current.scale.setScalar(s)
      coreRef.current.rotation.y = -idleAngle.current * 1.6
    }
    if (ringRef.current) {
      ringRef.current.rotation.z = idleAngle.current * 1.1 + explode * 1.4
      ringRef.current.position.y = explode * 0.38
    }
  })

  return (
    <group ref={rootRef} position={[2.3, 0.22, 0]} scale={0.84}>
      {/* 顶部 CNC 森林绿盖板 */}
      <group ref={topCapRef} position={[0, 0.62, 0]}>
        <RoundedBox args={[1.9, 0.36, 1.9]} radius={0.09} smoothness={4}>
          <meshStandardMaterial
            color="#0A5D3A"
            metalness={0.42}
            roughness={0.28}
          />
        </RoundedBox>
        {/* 亮黄精密游标卡条 */}
        <RoundedBox
          args={[1.15, 0.08, 0.18]}
          radius={0.03}
          position={[0, 0.2, 0.56]}
        >
          <meshStandardMaterial
            color="#E1F45B"
            metalness={0.18}
            roughness={0.26}
            emissive="#E1F45B"
            emissiveIntensity={0.14}
          />
        </RoundedBox>
        {/* 四角钛金属紧固柱 */}
        {[
          [-0.72, -0.72],
          [0.72, -0.72],
          [-0.72, 0.72],
          [0.72, 0.72],
        ].map(([cx, cz]) => (
          <mesh key={`${cx}-${cz}`} position={[cx, 0.18, cz]}>
            <cylinderGeometry args={[0.06, 0.06, 0.06, 18]} />
            <meshStandardMaterial
              color="#D8DAD3"
              metalness={0.85}
              roughness={0.2}
            />
          </mesh>
        ))}
      </group>

      {/* 底部 CNC 深绿基座 */}
      <group ref={bottomCapRef} position={[0, -0.62, 0]}>
        <RoundedBox args={[1.9, 0.36, 1.9]} radius={0.09} smoothness={4}>
          <meshStandardMaterial
            color="#063E26"
            metalness={0.45}
            roughness={0.3}
          />
        </RoundedBox>
        <mesh position={[0, -0.2, 0]}>
          <cylinderGeometry args={[0.52, 0.58, 0.08, 32]} />
          <meshStandardMaterial
            color="#D8DAD3"
            metalness={0.78}
            roughness={0.24}
          />
        </mesh>
      </group>

      {/* 左侧散热翼板 */}
      <group ref={leftWingRef} position={[-0.74, 0, 0]}>
        <RoundedBox args={[0.38, 0.88, 1.56]} radius={0.06} smoothness={4}>
          <meshStandardMaterial
            color="#0E6D45"
            metalness={0.38}
            roughness={0.32}
          />
        </RoundedBox>
        <RoundedBox
          args={[0.06, 0.52, 0.96]}
          radius={0.02}
          position={[-0.2, 0, 0]}
        >
          <meshStandardMaterial
            color="#E1F45B"
            metalness={0.2}
            roughness={0.28}
          />
        </RoundedBox>
      </group>

      {/* 右侧散热翼板 */}
      <group ref={rightWingRef} position={[0.74, 0, 0]}>
        <RoundedBox args={[0.38, 0.88, 1.56]} radius={0.06} smoothness={4}>
          <meshStandardMaterial
            color="#0E6D45"
            metalness={0.38}
            roughness={0.32}
          />
        </RoundedBox>
        <RoundedBox
          args={[0.06, 0.52, 0.96]}
          radius={0.02}
          position={[0.2, 0, 0]}
        >
          <meshStandardMaterial
            color="#FF5A1E"
            metalness={0.25}
            roughness={0.25}
          />
        </RoundedBox>
      </group>

      {/* 中央信号橘红精密机械核心（#FF5A1E 唯一高能焦点） */}
      <group ref={coreRef}>
        <mesh>
          <octahedronGeometry args={[0.56, 0]} />
          <meshStandardMaterial
            color="#FF5A1E"
            metalness={0.32}
            roughness={0.22}
            emissive="#FF5A1E"
            emissiveIntensity={0.22}
          />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.16, 0.16, 1.48, 24]} />
          <meshStandardMaterial
            color="#EAEAE4"
            metalness={0.86}
            roughness={0.18}
          />
        </mesh>
      </group>

      {/* 亮黄精密定位校准环 */}
      <mesh ref={ringRef} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.92, 0.036, 16, 64]} />
        <meshStandardMaterial
          color="#E1F45B"
          metalness={0.22}
          roughness={0.24}
          emissive="#E1F45B"
          emissiveIntensity={0.16}
        />
      </mesh>
    </group>
  )
}

export default function SculptureScene() {
  const [eligible, setEligible] = useState(false)
  const [visible, setVisible] = useState(true)
  const [opacity, setOpacity] = useState(1)
  const [paused, setPaused] = useState(false)
  const [capsule, setCapsule] = useState<{
    show: boolean
    x: number
    y: number
    dragging: boolean
  }>({ show: false, x: 0, y: 0, dragging: false })

  const stateRef = useRef<ChoreoState>({
    progress: 0,
    dragRotX: 0,
    dragRotY: 0,
    targetDragRotX: 0,
    targetDragRotY: 0,
    paused: false,
    hovering: false,
    dragging: false,
  })
  const dragOriginRef = useRef<{ x: number; y: number } | null>(null)

  // 检测桌面端视口、减少动态效果与 WebGL 可用性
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
        const ok = Boolean(
          probe.getContext("webgl2") || probe.getContext("webgl")
        )
        setEligible(ok)
      } catch {
        setEligible(false)
      }
    }

    evaluate()
    window.addEventListener("resize", evaluate)
    return () => window.removeEventListener("resize", evaluate)
  }, [])

  // 同步 GSAP ScrollTrigger 驱动 3D 运镜与 GPU 休眠
  useEffect(() => {
    if (!eligible) return

    const choreoEl = document.getElementById("choreo")
    if (!choreoEl) return

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: choreoEl,
        start: "top bottom",
        end: "top top",
        scrub: true,
        onUpdate: (self) => {
          stateRef.current.progress = self.progress
        },
      })

      ScrollTrigger.create({
        trigger: choreoEl,
        start: "bottom bottom",
        end: "bottom top",
        scrub: true,
        onUpdate: (self) => {
          const nextOpacity = Math.max(0, 1 - self.progress * 1.45)
          setOpacity(nextOpacity)
          setVisible(nextOpacity > 0.02)
        },
        onLeave: () => {
          setOpacity(0)
          setVisible(false)
        },
        onEnterBack: () => {
          setVisible(true)
        },
      })
    })

    return () => ctx.revert()
  }, [eligible])

  // 监听 Hero 右侧与 Choreo 左侧的 3D 交互热区（不阻断页面正常滚动）
  useEffect(() => {
    if (!eligible) return

    function isInsideStage(target: EventTarget | null): boolean {
      if (!(target instanceof Element)) return false
      return Boolean(target.closest("[data-stage-hitbox='3d']"))
    }

    function onPointerMove(e: PointerEvent) {
      if (stateRef.current.dragging && dragOriginRef.current) {
        const dx = e.clientX - dragOriginRef.current.x
        const dy = e.clientY - dragOriginRef.current.y
        dragOriginRef.current = { x: e.clientX, y: e.clientY }
        stateRef.current.targetDragRotY += dx * 0.011
        stateRef.current.targetDragRotX = THREE.MathUtils.clamp(
          stateRef.current.targetDragRotX + dy * 0.008,
          -0.8,
          0.8
        )
        setCapsule({ show: true, x: e.clientX, y: e.clientY, dragging: true })
        return
      }

      if (e.pointerType === "mouse" && isInsideStage(e.target)) {
        stateRef.current.hovering = true
        setCapsule({ show: true, x: e.clientX, y: e.clientY, dragging: false })
      } else if (stateRef.current.hovering) {
        stateRef.current.hovering = false
        setCapsule((prev) => ({ ...prev, show: false, dragging: false }))
      }
    }

    function onPointerDown(e: PointerEvent) {
      if (e.button !== 0 || !isInsideStage(e.target)) return
      stateRef.current.dragging = true
      dragOriginRef.current = { x: e.clientX, y: e.clientY }
      setCapsule({ show: true, x: e.clientX, y: e.clientY, dragging: true })
    }

    function onPointerUp() {
      if (!stateRef.current.dragging) return
      stateRef.current.dragging = false
      dragOriginRef.current = null
      setCapsule((prev) => ({ ...prev, dragging: false }))
    }

    window.addEventListener("pointermove", onPointerMove, { passive: true })
    window.addEventListener("pointerdown", onPointerDown)
    window.addEventListener("pointerup", onPointerUp)
    window.addEventListener("pointercancel", onPointerUp)
    return () => {
      window.removeEventListener("pointermove", onPointerMove)
      window.removeEventListener("pointerdown", onPointerDown)
      window.removeEventListener("pointerup", onPointerUp)
      window.removeEventListener("pointercancel", onPointerUp)
    }
  }, [eligible])

  if (!eligible) return null

  function togglePause() {
    setPaused((prev) => {
      const next = !prev
      stateRef.current.paused = next
      return next
    })
  }

  return (
    <>
      <div
        className="fixed inset-0 z-10 pointer-events-none transition-opacity duration-150"
        style={{ opacity }}
        aria-hidden="true"
      >
        <Canvas
          dpr={[1, 2]}
          frameloop={visible ? "always" : "never"}
          camera={{ position: [0, 0.35, 6.2], fov: 36 }}
          gl={{
            alpha: true,
            antialias: true,
            powerPreference: "high-performance",
          }}
        >
          <ambientLight intensity={0.75} />
          <directionalLight position={[6, 8, 7]} intensity={1.8} color="#FFFDF7" />
          <directionalLight
            position={[-6, -3, 4]}
            intensity={0.95}
            color="#E1F45B"
          />
          <pointLight position={[0, 0, 2.2]} intensity={1.35} color="#FF5A1E" />
          <MachinedSculpture stateRef={stateRef} />
        </Canvas>
      </div>

      {/* 保留原生鼠标光标：仅在 3D 区域旁浮现高对比亮黄胶囊 */}
      {visible && capsule.show && (
        <div
          className="fixed z-30 pointer-events-none select-none rounded-full bg-[#E1F45B] text-[#0A5D3A] px-2.5 py-1 tabular-mono text-[10px] font-bold tracking-[0.08em] shadow-md"
          style={{
            transform: `translate3d(${capsule.x + 16}px, ${capsule.y + 16}px, 0)`,
          }}
        >
          {capsule.dragging ? "ROTATING · 360°" : "DRAG TO ROTATE"}
        </div>
      )}

      {/* 右下角 32px 3D 旋转暂停/继续按钮 */}
      {visible && (
        <button
          type="button"
          onClick={togglePause}
          aria-label={paused ? "继续 3D 旋转" : "暂停 3D 旋转"}
          title={paused ? "继续 3D 旋转" : "暂停 3D 旋转"}
          className="press-btn fixed right-5 bottom-5 z-30 h-8 w-8 rounded-full border border-[#0A5D3A]/25 bg-[#F5F5F2]/90 backdrop-blur text-[#0A5D3A] hover:border-[#FF5A1E] hover:text-[#FF5A1E] grid place-items-center shadow-sm"
        >
          {paused ? (
            <svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor">
              <path d="M3 2.2L10 6L3 9.8V2.2Z" />
            </svg>
          ) : (
            <svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor">
              <rect x="2.5" y="2.2" width="2.4" height="7.6" rx="0.6" />
              <rect x="7.1" y="2.2" width="2.4" height="7.6" rx="0.6" />
            </svg>
          )}
        </button>
      )}
    </>
  )
}
