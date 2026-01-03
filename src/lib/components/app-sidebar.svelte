<script lang="ts">
	import * as Sidebar from "$lib/components/ui/sidebar";
	import {
		LayoutDashboard,
		FolderOpen,
		History,
		BarChart3,
		CheckSquare,
		FileText,
		Bot,
		Bug,
		FileClock,
		Settings
	} from "@lucide/svelte";
	import { page } from "$app/state";

	const navGroups = [
		{
			label: "Overview",
			items: [{ title: "Dashboard", href: "/", icon: LayoutDashboard }]
		},
		{
			label: "Browse",
			items: [
				{ title: "Projects", href: "/projects", icon: FolderOpen },
				{ title: "History", href: "/history", icon: History }
			]
		},
		{
			label: "Activity",
			items: [
				{ title: "Stats", href: "/stats", icon: BarChart3 },
				{ title: "Todos", href: "/todos", icon: CheckSquare },
				{ title: "Plans", href: "/plans", icon: FileText }
			]
		},
		{
			label: "System",
			items: [
				{ title: "Agents", href: "/agents", icon: Bot },
				{ title: "Debug Logs", href: "/debug", icon: Bug },
				{ title: "File History", href: "/file-history", icon: FileClock },
				{ title: "Settings", href: "/settings", icon: Settings }
			]
		}
	];

	function isActive(href: string): boolean {
		if (href === "/") {
			return page.url.pathname === "/";
		}
		return page.url.pathname.startsWith(href);
	}
</script>

<Sidebar.Root collapsible="icon">
	<Sidebar.Header>
		<Sidebar.Menu>
			<Sidebar.MenuItem>
				<Sidebar.MenuButton size="lg" class="font-bold flex items-center font-mono h-24! text-xs">
					<span class="mx-auto text-nowrap group-data-[collapsible=icon]:hidden">{"<CLAUDE_CODE_PORTAL>"}</span>
					<span class="text-[8px] mx-auto wrap-anywhere hidden group-data-[collapsible=icon]:block">{"<CCP>"}</span>
				</Sidebar.MenuButton>
			</Sidebar.MenuItem>
		</Sidebar.Menu>
	</Sidebar.Header>

	<Sidebar.Content>
		{#each navGroups as group}
			<Sidebar.Group>
				<Sidebar.GroupLabel>{group.label}</Sidebar.GroupLabel>
				<Sidebar.GroupContent>
					<Sidebar.Menu>
						{#each group.items as item (item.href)}
							<Sidebar.MenuItem>
								<Sidebar.MenuButton isActive={isActive(item.href)}>
									{#snippet child({ props })}
										<a href={item.href} {...props}>
											<item.icon class="size-4" />
											<span>{item.title}</span>
										</a>
									{/snippet}
								</Sidebar.MenuButton>
							</Sidebar.MenuItem>
						{/each}
					</Sidebar.Menu>
				</Sidebar.GroupContent>
			</Sidebar.Group>
		{/each}
	</Sidebar.Content>

	<Sidebar.Footer>
		<Sidebar.Menu>
			<Sidebar.MenuItem>
				<Sidebar.MenuButton size="sm" class="text-muted-foreground text-xs">
					v0.0.1
				</Sidebar.MenuButton>
			</Sidebar.MenuItem>
		</Sidebar.Menu>
	</Sidebar.Footer>

	<Sidebar.Rail />
</Sidebar.Root>
