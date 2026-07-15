"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { driver, type DriveStep } from "driver.js";
import "driver.js/dist/driver.css";

const desktopSteps: DriveStep[] = [
  {
    popover: {
      title: "欢迎使用装修管家",
      description:
        "这是一份快速漫游，带你了解核心功能。可随时点「跳过」结束，之后也可在设置里重新观看。",
    },
  },
  {
    element: "[data-tour='nav-rooms']",
    popover: {
      title: "房间管理",
      description:
        "先自定义项目里的房间，例如主卧、客厅、卫生间。后续预算可以细分到具体房间。",
      side: "right",
      align: "start",
    },
  },
  {
    element: "[data-tour='nav-budget']",
    popover: {
      title: "预算管理",
      description:
        "按分项制定预算，并可继续拆成子项（如拆除清运 → 厨房拆除），子项可关联房间。",
      side: "right",
      align: "start",
    },
  },
  {
    element: "[data-tour='nav-expenses']",
    popover: {
      title: "支出记账",
      description: "随时记一笔实际花费，关联预算分类与房间，方便对照预算进度。",
      side: "right",
      align: "start",
    },
  },
  {
    element: "[data-tour='nav-procurement']",
    popover: {
      title: "采购看板",
      description: "管理材料采购状态与金额，与预算分类联动，避免超支与漏项。",
      side: "right",
      align: "start",
    },
  },
  {
    element: "[data-tour='nav-phases']",
    popover: {
      title: "工序排期",
      description: "安排各施工阶段的计划日期，并与验收、日志等模块配合使用。",
      side: "right",
      align: "start",
    },
  },
  {
    element: "[data-tour='sidebar-collapse']",
    popover: {
      title: "收起侧栏",
      description: "点击这里可以把菜单收成图标，给表格和内容留出更多空间。",
      side: "right",
      align: "end",
    },
  },
  {
    element: "[data-tour='nav-settings']",
    popover: {
      title: "设置与协作",
      description:
        "在这里管理项目与成员邀请。需要时可重新观看本引导。准备好了，开始装修管理吧！",
      side: "right",
      align: "end",
    },
  },
];

const mobileSteps: DriveStep[] = [
  {
    popover: {
      title: "欢迎使用装修管家",
      description:
        "手机上可用底部导航快速出入：概览、采购、记一笔、通知；点「更多」可打开全部功能。",
    },
  },
  {
    popover: {
      title: "建议使用顺序",
      description:
        "① 房间里建好空间 → ② 预算里建分项（可拆子项并关联房间）→ ③ 记支出 / 管采购。电脑端侧栏会有更完整的逐步高亮引导。",
    },
  },
  {
    popover: {
      title: "开始使用",
      description: "可随时在「设置」里重新观看引导。祝装修顺利！",
    },
  },
];

async function markOnboardingComplete() {
  try {
    await fetch("/api/onboarding", { method: "POST" });
  } catch {
    // ignore
  }
}

export function OnboardingTour({ enabled }: { enabled: boolean }) {
  const started = useRef(false);
  const router = useRouter();

  useEffect(() => {
    if (!enabled || started.current) return;
    started.current = true;

    const timer = window.setTimeout(() => {
      const isDesktop = window.matchMedia("(min-width: 1024px)").matches;
      const tour = driver({
        showProgress: true,
        animate: true,
        allowClose: true,
        overlayOpacity: 0.55,
        stagePadding: 6,
        stageRadius: 10,
        nextBtnText: "下一步",
        prevBtnText: "上一步",
        doneBtnText: "开始使用",
        progressText: "{{current}} / {{total}}",
        steps: isDesktop ? desktopSteps : mobileSteps,
        onDestroyStarted: () => {
          void markOnboardingComplete().then(() => {
            router.refresh();
          });
          tour.destroy();
        },
      });

      tour.drive();
    }, 450);

    return () => {
      window.clearTimeout(timer);
    };
  }, [enabled, router]);

  return null;
}
