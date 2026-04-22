<template>
    <!-- 动态类名：只有管理端才锁定全屏，药师端让其自然滚动 -->
    <div class="inventory-page" :class="{ 'is-manager-view': currentView === 'manager' }">

        <!-- =================== 👨‍💻 管理端视图 (总控) =================== -->
        <template v-if="currentView === 'manager'">

            <!-- 🌟 管理端吸顶容器 -->
            <div class="sticky-header-container">
                <div class="header">
                    <h2>🏥 药品智能盘点系统</h2>
                    <div class="role-selector">
                        <label>当前操作视角：</label>
                        <select v-model="currentView">
                            <option value="manager">管理端 (总控)</option>
                            <option v-for="task in subTasks" :key="task.id" :value="task.id">
                                药师端 - {{ task.name }} ({{ task.locationPrefix }}区)
                            </option>
                        </select>
                    </div>
                </div>

                <!-- 1. 控制台操作区 (可折叠) -->
                <div class="section-toggle-bar" @click="isActionsExpanded = !isActionsExpanded">
                    <span>⚙️ 总控台操作区域</span>
                    <span class="toggle-icon">{{ isActionsExpanded ? '▼' : '▶' }}</span>
                </div>
                <div v-show="isActionsExpanded" class="actions-wrapper">
                    <div class="actions">
                        <div class="search-box">
                            <input type="text" v-model="searchQuery" placeholder="🔍 输入药品名称/规格/货位定位..."
                                class="search-input">
                        </div>

                        <div class="split-group">
                            <label>分单方式:</label>
                            <select v-model="splitMode" class="qty-input" style="width: 100px; padding: 4px;">
                                <option value="average">⚖️ 平均分配</option>
                                <option value="location">📍 按货位分</option>
                            </select>
                        </div>

                        <div class="split-group" v-if="splitMode === 'average'">
                            <label>分单份数:</label>
                            <input type="number" v-model.number="desiredTaskCount" min="1" class="qty-input">
                        </div>
                        <button class="btn-primary" @click="distributeTasks">
                            📄 {{ subTasks.length > 0 ? '重新划分盘点单' : '生成子盘点单' }}
                        </button>
                        <button class="btn-secondary" @click="triggerFileUpload">📂 导入主库存</button>
                        <button class="btn-secondary" @click="exportMasterTask">📤 导出总单</button>
                        <button class="btn-secondary" @click="exportSubTasks" :disabled="subTasks.length === 0"
                            :title="subTasks.length === 0 ? '请先生成子盘点单' : ''">📥 导出子单</button>

                        <button class="btn-secondary" @click="showExtraModal = true"
                            style="color: #faad14; border-color: #faad14;">📊 结余/盘盈/退药/破损/停嘱</button>

                        <input type="file" ref="fileInput" accept=".xlsx, .xls" style="display:none"
                            @change="handleFileUpload">
                        <input type="file" ref="extraFileInput" accept=".xlsx, .xls" style="display:none"
                            @change="handleExtraFileUpload">

                        <label class="toggle-agg" style="color: #d9363e; font-weight: bold;" title="保留已盘点数据">
                            <input type="checkbox" v-model="isMergeImport"> 🔄 保留预盘点导入
                        </label>
                        <label class="toggle-agg">
                            <input type="checkbox" v-model="isAggregated"> 合并相同药品(看明细)
                        </label>
                        <button class="btn-secondary" @click="resetInventory">🔄 重置盘点</button>
                        <button class="btn-secondary" @click="promptForPackagingConfig">📦 包装规格</button>

                        <div class="stats">
                            <span>总条目: {{ masterList.length }}</span>
                            <span>已盘: {{ countedItems }}</span>
                            <span :class="{ 'has-diff': diffItems > 0 }">差异: {{ diffItems }}</span>
                        </div>
                    </div>
                </div>

                <!-- 2. 子任务卡片区 (可折叠) -->
                <div v-if="subTasks.length > 0" style="margin-top: 10px;">
                    <div class="section-toggle-bar" @click="isTasksExpanded = !isTasksExpanded">
                        <span>📋 已生成的子任务单 <small
                                style="font-weight:normal; color:#666;">(点击卡片可直接进入该单执行盘点)</small></span>
                        <span class="toggle-icon">{{ isTasksExpanded ? '▼' : '▶' }}</span>
                    </div>

                    <div v-show="isTasksExpanded" class="task-cards-wrapper">
                        <div class="task-cards">
                            <div v-for="task in subTasks" :key="task.id" class="card clickable-card"
                                @click="currentView = task.id">
                                <!-- 电脑端显示的完整标题 -->
                                <h4 class="desktop-title"
                                    :style="{ color: task.name.includes('专管') ? '#ff4d4f' : 'inherit' }">
                                    {{ task.name }}
                                </h4>
                                <!-- 手机端显示的超短简称 -->
                                <h4 class="mobile-title"
                                    :style="{ color: task.name.includes('专管') ? '#ff4d4f' : 'inherit' }">
                                    {{ getShortName(task.name) }}
                                </h4>

                                <!-- 把详细信息用一个 div 包裹起来，方便手机端一键隐藏 -->
                                <div class="card-details">
                                    <p>负责区域: {{ task.locationPrefix }}</p>
                                    <p>包含条目: {{ task.itemIds.length }} 项</p>
                                    <p>进度: {{ getTaskProgress(task) }}%</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- 🌟 管理端下方内部滚动大表格 -->
            <div class="main-content-scroll" style="padding: 0px 0px;">
                <table class="data-table" style="padding: 0px 20px;">
                    <thead>
                        <tr>
                            <th width="100">药品编码</th>
                            <th>药品名称</th>
                            <th>规格</th>
                            <th>药柜位置</th>
                            <template v-if="isAggregated">
                                <th style="background: #fafafa;">原始账面</th>
                                <th style="background: #e6ffed;">结余量(+)</th>
                                <th style="background: #fffbe6; color: #faad14;">盘盈量(-)</th> <!-- 👈 新增表头 -->
                                <th style="background: #f0f5ff; font-weight: bold;">最终账面</th>
                                <th style="background: #f6ffed;">现场盘点</th>
                                <th style="background: #e6f7ff;">退药量(+)</th>
                                <th style="background: #fff0f6;">破损量(+)</th>
                                <th style="background: #fff1f0;">停嘱量(-)</th>
                                <th style="background: #fffbe6; font-weight: bold;">最终盘点</th>
                            </template>
                            <template v-else>
                                <th>账面库存</th>
                                <th>实盘数量</th>
                            </template>
                            <th>状态</th>
                        </tr>
                    </thead>
                    <tbody v-for="item in managerDisplayList" :key="item.id">
                        <!-- 主干行 -->
                        <tr :class="[getRowClass(item), { 'clickable-row': isAggregated, 'expanded-main-row': expandedRowIds.includes(item.id) }]"
                            @click="toggleExpand(item.id)">
                            <td>
                                <span v-if="isAggregated" class="expand-icon">{{ expandedRowIds.includes(item.id) ? '▼'
                                    : '▶' }}</span>
                                {{ item.code }}
                            </td>
                            <td>{{ item.name }}</td>
                            <td>{{ item.spec }}</td>
                            <td>{{ item.location }}</td>

                            <template v-if="isAggregated">
                                <td>{{ formatDualUnit(item.originalStock, item) }}</td>
                                <td style="color: #52c41a;">{{ item.surplusQty > 0 ? '+' +
                                    formatDualUnit(item.surplusQty, item) : '-' }}</td>
                                <!-- 👇 新增：显示盘盈量，带减号 -->
                                <td style="color: #faad14;">{{ item.overageQty > 0 ? '-' +
                                    formatDualUnit(item.overageQty, item) : '-' }}</td>
                                <td><strong>{{ formatDualUnit(item.stock, item) }}</strong></td>
                                <td>{{ item.fieldActual !== null ? formatDualUnit(item.fieldActual, item) : '-' }}</td>
                                <td style="color: #1890ff;">{{ item.returnQty > 0 ? '+' + formatDualUnit(item.returnQty,
                                    item) : '-' }}</td>
                                <td style="color: #eb2f96;">{{ item.damageQty > 0 ? '+' + formatDualUnit(item.damageQty,
                                    item) : '-' }}</td>
                                <td style="color: #f5222d;">{{ item.stopQty > 0 ? '-' + formatDualUnit(item.stopQty,
                                    item) : '-' }}</td>
                                <td>
                                    <strong v-if="item.actual !== null">{{ formatDualUnit(item.actual, item) }}</strong>
                                    <span v-else>-</span>
                                </td>
                            </template>
                            <template v-else>
                                <td>{{ formatDualUnit(item.stock, item) }}</td>
                                <td><span v-if="item.actual !== null">{{ formatDualUnit(item.actual, item)
                                }}</span><span v-else>-</span></td>
                            </template>

                            <td>
                                <span v-if="item.actual === null" class="tag-pending">
                                    待盘<span v-if="isAggregated && item.totalCount > 1"
                                        style="font-size: 0.9em; opacity: 0.8;">(0/{{
                                            item.totalCount }})</span>
                                </span>
                                <span v-else-if="isAggregated && !item.isFullyCounted" class="tag-pending">
                                    盘点中 <strong style="color: #faad14;">({{ item.countedCount }}/{{ item.totalCount
                                        }})</strong>
                                </span>
                                <span v-else-if="item.actual === item.stock" class="tag-success">正常</span>

                                <!-- 👇 新增：盘盈 (正数，加号，绿色) -->
                                <span v-else-if="item.actual > item.stock" class="tag-success"
                                    style="font-weight: bold;">
                                    +{{ item.actual - item.stock }}{{ getUnitName(item) }}
                                </span>

                                <!-- 👇 新增：盘亏 (负数自带减号，红色) -->
                                <span v-else class="tag-danger" style="font-weight: bold;">
                                    {{ item.actual - item.stock }}{{ getUnitName(item) }}
                                </span>
                            </td>
                        </tr>

                        <!-- 展开的明细行 -->
                        <tr v-if="isAggregated && expandedRowIds.includes(item.id)" class="expanded-row-wrapper">
                            <td colspan="100%">
                                <div class="inner-table-container">
                                    <div class="inner-table-title">📂 【{{ item.name }}】现场货位分布明细：</div>
                                    <table class="inner-table">
                                        <thead>
                                            <tr>
                                                <th>所属盘点任务单</th>
                                                <th>具体货位位置</th>
                                                <th>该位置原始账面</th>
                                                <th>现场录入数量</th>
                                                <th>盘点状态</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr v-for="raw in item.rawItems" :key="raw.id">
                                                <td style="color: #1890ff;">{{ getTaskNameByItemId(raw.id) }}</td>
                                                <td><strong>{{ raw.location || '新增位置/无' }}</strong></td>
                                                <td>{{ formatDualUnit(raw.stock, raw) }}</td>
                                                <td>
                                                    <strong v-if="raw.actual !== null" style="color: #52c41a;">{{
                                                        formatDualUnit(raw.actual,
                                                            raw) }}</strong>
                                                    <span v-else style="color: #ccc;">未录入</span>
                                                </td>
                                                <td>
                                                    <span v-if="raw.actual === null" class="tag-pending"
                                                        style="background:transparent; border: 1px solid #faad14;">未盘完</span>
                                                    <span v-else-if="raw.actual === raw.stock" class="tag-success"
                                                        style="background:transparent; border: 1px solid #52c41a;">相符</span>
                                                    <span v-else class="tag-danger"
                                                        style="background:transparent; border: 1px solid #ff4d4f;">
                                                        异 {{ formatDualUnit(raw.actual - raw.stock, raw) }}
                                                    </span>
                                                </td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </template>


        <!-- =================== 👩‍⚕️ 药师端视图 (执行) =================== -->
        <!-- =================== 👩‍⚕️ 药师端视图 (执行) =================== -->
        <template v-else>
            <!-- 👇 1. 药师端头部 (修改为吸顶效果) -->
            <div class="pharmacist-normal-header sticky-pharmacist-header">
                <div class="header" style="margin-bottom: 8px;">
                    <h2 style="margin: 0; font-size: 16px;">🏥 药品盘点执行</h2>
                    <div class="role-selector">
                        <select v-model="currentView" style="padding: 4px 8px; font-size: 13px;">
                            <option value="manager">返回管理端</option>
                            <option v-for="task in subTasks" :key="task.id" :value="task.id">
                                {{ task.name }}
                            </option>
                        </select>
                    </div>
                </div>

                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div>
                        <h3
                            :style="{ color: getCurrentTask()?.name.includes('专管') ? '#ff4d4f' : '#1890ff', margin: '0 0 3px 0', fontSize: '15px' }">
                            📝 {{ getCurrentTask()?.name }}
                        </h3>
                    </div>
                    <button class="btn-sm" @click="openAddDrugModal"
                        style="color: #52c41a; border-color: #52c41a; height: 28px; padding: 0 10px;">➕ 盘盈</button>
                </div>

                <!-- 药师端定位搜索框 (吸顶) -->
                <div class="search-box pharmacist-search" style="margin-top: 10px; width: 100%; display: flex;">
                    <input type="text" v-model="searchQuery" @keyup.enter="scrollToDrug"
                        placeholder="🔍 输拼音/名称定位(按回车)..." class="search-input"
                        style="flex: 1; min-width: 0; padding: 8px 15px;">
                    <button class="btn-primary btn-sm" @click="scrollToDrug"
                        style="border-radius: 20px; margin-left: 8px; white-space: nowrap;">定位</button>
                </div>
            </div>

            <!-- 👇 2. 药师端列表区域 (自然滚动) -->
            <div class="pharmacist-list-container" style="max-width: 800px; margin: 0 auto; width: 100%;">
                <div class="inventory-list">
                    <div v-for="item in getCurrentTaskItems()" :key="item.id" :id="'drug-card-' + item.id"
                        class="inventory-item" :class="{ 'highlight-flash': highlightedDrugId === item.id }">
                        <div class="item-info">
                            <span class="loc-badge">{{ item.location }}</span>
                            <div class="details" style="flex: 1;">
                                <strong style="font-size: 15px;">{{ item.name }}</strong>
                                <small style="color: #666;">{{ item.spec }}</small>
                            </div>
                        </div>
                        <div class="item-action" style="flex-wrap: nowrap;">

                            <!-- 双单位输入框 -->
                            <div v-if="getPackSize(item) > 1" class="dual-inputs" style="flex: 1; width: 100%;">
                                <div class="input-group" style="width: 100%;">
                                    <input type="number" class="input-sm" :placeholder="getLargeUnitName(item)"
                                        :value="item.actual !== null ? Math.floor(item.actual / getPackSize(item)) : ''"
                                        @change="updateDualCount(item, 'box', $event.target.value)"
                                        style="width: 100%; padding: 8px;" />
                                    <span class="suffix">{{ getLargeUnitName(item) }}</span>
                                </div>
                                <div class="input-group" style="width: 100%;">
                                    <input type="number" class="input-sm" placeholder="散"
                                        :value="item.actual !== null ? item.actual % getPackSize(item) : ''"
                                        @change="updateDualCount(item, 'unit', $event.target.value)"
                                        style="width: 100%; padding: 8px;" />
                                    <span class="suffix">{{ getUnitName(item) }}</span>
                                </div>
                            </div>

                            <!-- 👇 修复：单单位输入框被挤压变短的问题，强制宽度100% -->
                            <div v-else class="input-group" style="flex: 1; width: 100%;">
                                <input type="number" class="input-sm" v-model.number="item.tempInput" placeholder="输入数量"
                                    @change="updateCount(item.id, item.tempInput)"
                                    style="padding: 10px; font-size: 15px; width: 100%; border: 1px solid #1890ff;" />
                                <span class="suffix"
                                    style="color: #333; font-size: 14px; font-weight: bold; white-space: nowrap; margin-left: 5px;">
                                    {{ getUnitName(item) }}
                                </span>
                            </div>

                            <span v-if="item.actual !== null" class="saved-mark"
                                style="white-space: nowrap; font-size: 12px;">✅已录</span>
                        </div>
                    </div>
                </div>
            </div>
        </template>

        <!-- 药师端：回到顶部浮动按钮 -->
        <button v-if="currentView !== 'manager' && showBackToTop" class="back-to-top-btn" @click="scrollToTop">
            ⬆️ 顶部
        </button>

        <!-- =================== 🪟 全局弹窗区域 (不影响流) =================== -->

        <!-- 包装规格配置面板 -->
        <div v-if="showPackagingConfig" class="config-panel-overlay">
            <div class="config-panel">
                <div class="panel-header-sm">
                    <div style="display: flex; align-items: center; gap: 20px;">
                        <h3 style="margin: 0;">📦 包装规格配置</h3>
                        <div class="search-box" style="margin: 0;">
                            <input type="text" v-model="specSearchQuery" placeholder="🔍 检索编码/名称/规格..."
                                class="search-input" style="width: 200px; padding: 6px 15px;">
                        </div>
                    </div>
                    <div class="panel-actions">
                        <button class="btn-sm" @click="addNewSpec" style="color: #52c41a; border-color: #52c41a;">➕
                            新增药品</button>
                        <button class="btn-sm" @click="autoGenerateSpecs">⚡ 自动提取</button>
                        <button class="btn-primary btn-sm" @click="saveSpecs">💾 保存配置</button>
                        <button class="btn-sm close-btn" @click="showPackagingConfig = false"
                            style="margin-left: 10px;">✖</button>
                    </div>
                </div>
                <div class="table-scroll">
                    <table class="data-table spec-table">
                        <thead>
                            <tr>
                                <th>编码</th>
                                <th>名称</th>
                                <th>规格</th>
                                <th>包装数量</th>
                                <th>小单位</th>
                                <th>大单位</th>
                                <th>操作</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="(p, index) in filteredPackagingList" :key="p.code || index">
                                <td><input v-if="p.isNew" type="text" v-model="p.code" class="qty-input"
                                        style="width: 70px;" placeholder="必填"><span v-else>{{ p.code }}</span></td>
                                <td><input v-if="p.isNew" type="text" v-model="p.name" class="qty-input"
                                        style="width: 120px;" placeholder="药品名称"><span v-else>{{ p.name }}</span></td>
                                <td><input v-if="p.isNew" type="text" v-model="p.spec" class="qty-input"
                                        style="width: 100px;" placeholder="规格"><span v-else>{{ p.spec }}</span></td>
                                <td><input type="number" v-model.number="p.packSize" class="qty-input"
                                        style="width: 60px;">
                                </td>
                                <td><input type="text" v-model="p.unit" class="qty-input" style="width: 60px;"></td>
                                <td><input type="text" v-model="p.largeUnit" class="qty-input" style="width: 60px;"
                                        placeholder="null"></td>
                                <td><button class="btn-sm delete-btn" @click="removeSpec(p)" title="删除本行">❌</button>
                                </td>
                            </tr>
                            <tr v-if="filteredPackagingList.length === 0">
                                <td colspan="7" class="empty-tip">暂无匹配的配置</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>

        <!-- 辅助数据面板 (退药/破损/停嘱/结余) -->
        <div v-if="showExtraModal" class="config-panel-overlay">
            <div class="config-panel">
                <div class="panel-header-sm">
                    <h3>📊 辅助盘点数据管理</h3>
                    <div class="panel-actions">
                        <button class="btn-sm" :class="{ active: extraTab === 'surplus' }"
                            @click="extraTab = 'surplus'">结余表</button>
                        <button class="btn-sm" :class="{ active: extraTab === 'overages' }"
                            @click="extraTab = 'overages'">盘盈表</button> <!-- 👈 新增按钮 -->
                        <button class="btn-sm" :class="{ active: extraTab === 'returns' }"
                            @click="extraTab = 'returns'">退药表</button>
                        <button class="btn-sm" :class="{ active: extraTab === 'damages' }"
                            @click="extraTab = 'damages'">破损表</button>
                        <button class="btn-sm" :class="{ active: extraTab === 'stops' }"
                            @click="extraTab = 'stops'">停嘱表</button>
                        <button class="btn-sm close-btn" @click="showExtraModal = false"
                            style="margin-left: 20px;">✖</button>
                    </div>
                </div>
                <div style="margin-bottom: 10px; display: flex; align-items: center; gap: 10px;">
                    <button class="btn-primary btn-sm" @click="triggerExtraUpload(extraTab)">📂 导入{{ extraTabName
                    }}Excel</button>
                    <button class="btn-sm" @click="startAddExtra" style="color: #52c41a; border-color: #52c41a;">➕
                        手动新增</button>
                    <button class="btn-sm" @click="clearAllExtras"
                        style="color: #ff4d4f; border-color: #ff4d4f; margin-left: auto;">🧨 一键清空5个辅助表</button>
                </div>
                <div class="table-scroll">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>药品编码</th>
                                <th>药品名称</th>
                                <th>药品规格</th>
                                <th>{{ extraTabName }}数量</th>
                                <th width="50">操作</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-if="isAddingExtra" style="background: #f6ffed;">
                                <td colspan="3" style="position: relative;">
                                    <input type="text" v-model="extraSearchQuery" @input="handleExtraSearchInput"
                                        @focus="showExtraDropdown = true" placeholder="🔍 搜拼音/名称..." class="qty-input"
                                        style="width: 100%; padding: 6px;">
                                    <ul v-if="showExtraDropdown && extraSearchQuery" class="autocomplete-dropdown">
                                        <li v-for="drug in extraDrugSuggestions" :key="drug.code"
                                            @click="selectExtraDrug(drug)" class="autocomplete-item">
                                            <strong>{{ drug.name }}</strong> <span
                                                style="color:#888; font-size:12px;">({{
                                                    drug.spec }})</span>
                                        </li>
                                    </ul>
                                </td>
                                <td><input type="number" v-model.number="newExtraQty" placeholder="数量" class="qty-input"
                                        style="width: 80px;"></td>
                                <td><button class="btn-sm" @click="saveNewExtra"
                                        style="color: #1890ff; padding: 2px 6px;">保存</button><button
                                        class="btn-sm delete-btn" @click="isAddingExtra = false">✖</button></td>
                            </tr>
                            <tr v-for="(item, index) in currentExtraList" :key="index">
                                <td>{{ item.code }}</td>
                                <td>{{ item.name }}</td>
                                <td>{{ item.spec }}</td>
                                <td><strong style="color: #1890ff;">{{ item.qty }}</strong></td>
                                <td><button class="btn-sm delete-btn" @click="deleteExtraRecord(index)">❌</button></td>
                            </tr>
                            <tr v-if="currentExtraList.length === 0 && !isAddingExtra">
                                <td colspan="5" class="empty-tip">暂无{{ extraTabName }}数据，请点击导入或手动新增</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>

        <!-- 盘盈新增药品弹窗 -->
        <div v-if="showAddDrugModal" class="config-panel-overlay">
            <div class="config-panel" style="max-width: 450px;">
                <div class="panel-header-sm">
                    <h3>➕ 盘盈录入 (新增实物)</h3>
                    <button class="btn-sm close-btn" @click="showAddDrugModal = false">✖</button>
                </div>
                <div style="display: flex; flex-direction: column; gap: 15px; margin-top: 10px;">
                    <div style="position: relative;">
                        <label style="font-size: 12px; color: #666;">1. 搜索并选择药品 (限规格表内)</label>
                        <input type="text" v-model="addDrugSearchQuery" @input="selectedAddDrug = null"
                            @focus="showAddDrugDropdown = true" placeholder="🔍 输拼音/名称/规格..." class="qty-input"
                            style="width: 100%; padding: 8px; margin-top: 5px;">
                        <ul v-if="showAddDrugDropdown && addDrugSearchQuery" class="autocomplete-dropdown">
                            <li v-for="drug in addDrugSuggestions" :key="drug.code" @click="selectAddDrugItem(drug)"
                                class="autocomplete-item">
                                <strong>{{ drug.name }}</strong> <span style="color:#888; font-size:12px;">({{ drug.spec
                                }})</span>
                            </li>
                        </ul>
                    </div>
                    <div>
                        <label style="font-size: 12px; color: #666;">2. 所在货位</label>
                        <input type="text" v-model="addDrugLocation" class="qty-input"
                            style="width: 100%; padding: 8px; margin-top: 5px;">
                    </div>
                    <div>
                        <label style="font-size: 12px; color: #666;">3. 实盘数量 (最小单位总数)</label>
                        <div class="input-group" style="margin-top: 5px;">
                            <input type="number" v-model.number="addDrugQty" placeholder="输入纯数字" class="qty-input"
                                style="width: 100%; padding: 8px;">
                            <span v-if="selectedAddDrug"
                                style="margin-left: 10px; color: #1890ff; font-weight: bold; white-space: nowrap;">
                                {{ getUnitName(selectedAddDrug) }}
                            </span>
                        </div>
                    </div>
                    <button class="btn-primary" @click="submitNewDrug"
                        style="margin-top: 10px; width: 100%; padding: 10px;">💾
                        保存并加入当前盘点单</button>
                </div>
            </div>
        </div>

    </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue';
import axios from 'axios';
import * as XLSX from 'xlsx';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const currentView = ref('manager');
const masterList = ref([]);
const subTasks = ref([]);
const fileInput = ref(null);
const extraFileInput = ref(null);
const isAggregated = ref(true);
const isMergeImport = ref(true);
const desiredTaskCount = ref(3);
const splitMode = ref('average'); // 👈 【新增这行】定义分单模式
const searchQuery = ref('');
let pollTimer = null;
const isSpecialLoc = (loc) => /(精二|麻|未列)/.test(loc || '');
// ====== 管理端面板折叠控制 ======
const isActionsExpanded = ref(true);
const isTasksExpanded = ref(true);


// ====== 药师端：回到顶部功能 ======
const showBackToTop = ref(false);
const handleScroll = () => {
    showBackToTop.value = window.scrollY > 300; // 滚动超过300px显示按钮
};
const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' }); // 平滑滚动到顶部
};
const getShortName = (name) => {
    if (name.includes('专管')) return '专管';
    // 匹配括号里的内容 [A柜] -> A柜
    const match = name.match(/\[(.*?)\]/);
    if (match) {
        let core = match[1];
        // 去掉多余的字，让它在手机上更短
        core = core.replace('柜', '').replace('号统排机', '号').replace('架', '');
        return core;
    }
    // 兼容平均分配模式
    const avgMatch = name.match(/常规子任务单 (\d+)/);
    if (avgMatch) return `单${avgMatch[1]}`;
    return name.substring(0, 4);
};

// ====== 展开明细行控制 ======
const expandedRowIds = ref([]);
const toggleExpand = (id) => {
    if (!isAggregated.value) return;
    const index = expandedRowIds.value.indexOf(id);
    if (index > -1) expandedRowIds.value.splice(index, 1);
    else expandedRowIds.value.push(id);
};
const getTaskNameByItemId = (itemId) => {
    const task = subTasks.value.find(t => t.itemIds.includes(itemId));
    return task ? task.name : '未分配/专管单';
};

// ====== 药师端：定位查找与高亮闪烁 ======
const highlightedDrugId = ref(null);
const getCurrentTaskItems = () => {
    const task = getCurrentTask();
    if (!task) return [];
    // 药师端不再进行 filter 隐藏过滤，永远返回完整的列表
    return masterList.value
        .filter(item => task.itemIds.includes(item.id))
        .sort((a, b) => (a.location || '').localeCompare(b.location || ''))
        .map(item => ({ ...item, tempInput: item.actual }));
};
const scrollToDrug = () => {
    if (!searchQuery.value) return;
    const keyword = searchQuery.value.toLowerCase();
    const taskItems = getCurrentTaskItems();
    const targetItem = taskItems.find(item =>
        (item.name && item.name.toLowerCase().includes(keyword)) ||
        (item.code && String(item.code).toLowerCase().includes(keyword)) ||
        (item.location && String(item.location).toLowerCase().includes(keyword))
    );

    if (targetItem) {
        highlightedDrugId.value = targetItem.id;
        nextTick(() => {
            const el = document.getElementById('drug-card-' + targetItem.id);
            if (el) {
                const y = el.getBoundingClientRect().top + window.scrollY - 100;
                window.scrollTo({ top: y, behavior: 'smooth' });
                setTimeout(() => {
                    if (highlightedDrugId.value === targetItem.id) {
                        highlightedDrugId.value = null;
                    }
                }, 3000);
            }
        });
    } else {
        alert('当前任务单中未找到该药品/位置，请检查拼写！');
    }
};

// ====== 包装规格相关 ======
const showPackagingConfig = ref(false);
const packagingList = ref([]);
const specSearchQuery = ref('');
const filteredPackagingList = computed(() => {
    if (!specSearchQuery.value) return packagingList.value;
    const keyword = specSearchQuery.value.toLowerCase();
    return packagingList.value.filter(p =>
        (p.name && p.name.toLowerCase().includes(keyword)) ||
        (p.code && String(p.code).toLowerCase().includes(keyword)) ||
        (p.spec && p.spec.toLowerCase().includes(keyword))
    );
});

// ====== 辅助盘点数据 ======
const showExtraModal = ref(false);
const extraTab = ref('surplus');
const extraData = ref({ surplus: [], returns: [], damages: [], stops: [] });
const extraTabName = computed(() => {
    if (extraTab.value === 'surplus') return '结余';
    if (extraTab.value === 'overages') return '盘盈'; // 👈 新增盘盈名字
    if (extraTab.value === 'returns') return '退药';
    if (extraTab.value === 'damages') return '破损';
    return '停嘱';
});
const currentExtraList = computed(() => extraData.value[extraTab.value]);

// 统计数据
const countedItems = computed(() => masterList.value.filter(i => i.actual !== null).length);
const diffItems = computed(() => masterList.value.filter(i => i.actual !== null && i.actual !== i.stock).length);

// ====== 数据拉取函数 ======
const fetchData = async () => {
    try {
        const response = await axios.get(`${API_BASE_URL}/DrugInventory`);
        if (response.data) {
            masterList.value = response.data.items || [];
            let tasks = response.data.tasks || [];

            // 👉 全新智能排序逻辑
            tasks.sort((a, b) => {
                // 1. 特权：名字里带“专管”的永远排在最前面 (最左上角)
                if (a.name.includes('专管') && !b.name.includes('专管')) return -1;
                if (!a.name.includes('专管') && b.name.includes('专管')) return 1;

                // 2. 智能对比：自带识别数字大小、字母顺序、中文拼音
                // { numeric: true } 能让 "2号" 排在 "10号" 前面，而不是当成纯文本排
                return a.name.localeCompare(b.name, 'zh-CN', { numeric: true });
            });

            subTasks.value = tasks;
        }
    } catch (error) { console.error("获取数据失败:", error); }
};


const fetchExtras = async () => {
    try {
        const response = await axios.get(`${API_BASE_URL}/DrugInventory/extras`);
        if (response.data) {
            extraData.value.surplus = response.data.surplus || [];
            extraData.value.overages = response.data.overages || []; // 👈 新增拉取盘盈表
            extraData.value.returns = response.data.returns || [];
            extraData.value.damages = response.data.damages || [];
            extraData.value.stops = response.data.stops || [];
        }
    } catch (error) { console.error("获取辅助数据失败:", error); }
};

const fetchSpecs = async () => {
    try {
        const res = await axios.get(`${API_BASE_URL}/DrugInventory/specs`);
        if (res.data) {
            packagingList.value = res.data.map(p => ({
                ...p,
                packSize: p.packSize || p.pack_size || 1,
                unit: p.unit || '支',
                largeUnit: p.largeUnit || p.large_unit
            }));
        }
    } catch (e) { console.error("获取包装规格失败", e); }
};

const startPolling = () => { if (pollTimer) return; pollTimer = setInterval(fetchData, 2000); };
const stopPolling = () => { if (pollTimer) { clearInterval(pollTimer); pollTimer = null; } };

onMounted(() => {
    fetchData(); fetchExtras(); fetchSpecs();
    if (currentView.value === 'manager') startPolling();
    window.addEventListener('scroll', handleScroll);
});

onUnmounted(() => {
    stopPolling();
    window.removeEventListener('scroll', handleScroll); // 👈 新增这行
});


watch(currentView, (newVal) => {
    searchQuery.value = '';
    highlightedDrugId.value = null; // 切视角时清空高亮
    if (newVal === 'manager') { fetchData(); fetchExtras(); startPolling(); }
    else { stopPolling(); }
});

// ====== 任务分发与状态 ======
// ====== 任务分发与状态 ======
const distributeTasks = async () => {
    if (masterList.value.length === 0) {
        return alert('当前没有库存数据，无法生成盘点单！请先导入主库存。');
    }

    if (subTasks.value.length > 0) {
        const password = prompt('警告：重新划分会打乱当前药师的可见列表！\n（注：已经盘点的数量绝对不会丢失）\n\n请输入管理员密码确认操作:');
        if (password !== '1714') {
            if (password !== null) alert('密码错误，操作取消！');
            return;
        }
    }

    const specialList = masterList.value.filter(item => isSpecialLoc(item.location));
    const normalList = masterList.value.filter(item => !isSpecialLoc(item.location));
    const newTasks = [];

    // 1. 专管药保持独立抽取 (系统自动秒盘)
    if (specialList.length > 0) {
        specialList.sort((a, b) => (a.location || '').localeCompare(b.location || ''));
        newTasks.push({
            id: `t_${Date.now()}_sp`,
            name: `专管药品单 (麻/精/未列)`,
            locationPrefix: '专柜专区',
            itemIds: specialList.map(item => item.id)
        });
    }

    // 2. 常规药品分配逻辑
    if (normalList.length > 0) {

        if (splitMode.value === 'average') {
            // ==================================
            // 模式 A: 平均分配 (原逻辑)
            // ==================================
            const sortedList = [...normalList].sort((a, b) => (a.location || '').localeCompare(b.location || ''));
            const taskCount = Math.max(1, Math.floor(desiredTaskCount.value));
            const totalItems = sortedList.length;
            const baseCount = Math.floor(totalItems / taskCount);
            const remainder = totalItems % taskCount;

            let currentIndex = 0;
            let taskNum = 1;

            for (let i = 0; i < taskCount; i++) {
                const count = baseCount + (i < remainder ? 1 : 0);
                if (count === 0) continue;
                const chunk = sortedList.slice(currentIndex, currentIndex + count);
                currentIndex += count;
                const startLoc = chunk[0].location || '无';
                const endLoc = chunk[chunk.length - 1].location || '无';
                const locDesc = startLoc === endLoc ? startLoc : `${startLoc} ~ ${endLoc}`;

                newTasks.push({
                    id: `t_${Date.now()}_${i}`,
                    name: `常规子任务单 ${taskNum}`,
                    locationPrefix: locDesc,
                    itemIds: chunk.map(item => item.id)
                });
                taskNum++;
            }

        } else if (splitMode.value === 'location') {
            // ==================================
            // 模式 B: 按货位大区分配 (智能提取主柜/架)
            // ==================================
            const getMainLocation = (loc) => {
                if (!loc || loc === '未分配位置' || loc === '新增位置/无') return '未分配区域';

                // 规则1：包含“统排机”
                const machineMatch = loc.match(/^(\d+号统排机)/);
                if (machineMatch) return machineMatch[1];

                // 规则2：重点提取 TPN架、Y输液架、W输液架 (必须放在单字母提取的前面)
                const rackMatch = loc.match(/^(TPN架|[a-zA-Z]输液架)/i);
                if (rackMatch) return rackMatch[1].toUpperCase();

                // 规则3：以单个英文字母紧跟数字开头，例如 "A401" -> 返回 "A柜"
                const letterMatch = loc.match(/^([a-zA-Z])\d+/);
                if (letterMatch) return letterMatch[1].toUpperCase() + '柜';

                // 规则4：如果有下划线分隔，取下划线前面的作为大区
                if (loc.includes('_')) return loc.split('_')[0];

                // 规则5：提取纯汉字或字母前缀
                const textMatch = loc.match(/^([\u4e00-\u9fa5a-zA-Z]+)/);
                if (textMatch) return textMatch[1];

                return loc; // 兜底返回原名
            };

            const locationGroups = {};

            // 归类分组
            normalList.forEach(item => {
                const mainLoc = getMainLocation(item.location);
                if (!locationGroups[mainLoc]) {
                    locationGroups[mainLoc] = [];
                }
                locationGroups[mainLoc].push(item);
            });

            // 获取按字母/拼音严格排序的货位大区列表 (A-Z排序)
            const sortedLocations = Object.keys(locationGroups).sort((a, b) => a.localeCompare(b, 'zh-CN'));

            // 为每一个货位大区创建一个独立的子单
            sortedLocations.forEach((mainLoc, index) => {
                const itemsInLoc = locationGroups[mainLoc];
                newTasks.push({
                    id: `t_${Date.now()}_loc_${index}`,
                    name: `[${mainLoc}] 盘点单`,
                    locationPrefix: mainLoc,
                    itemIds: itemsInLoc.map(item => item.id)
                });
            });
        }


    }

    subTasks.value = newTasks;

    try {
        await axios.post(`${API_BASE_URL}/DrugInventory/tasks`, subTasks.value);
        let msg = `已成功划分 ${subTasks.value.length} 个子任务！`;
        if (specialList.length > 0) {
            msg += `\n（系统已自动抽取并秒盘了 ${specialList.length} 个特管药品）`;
        }
        alert(msg);
    } catch (e) {
        alert('保存任务失败: ' + (e.response?.data || e.message));
    }
};

const getCurrentTask = () => subTasks.value.find(t => t.id === currentView.value);

// ====== 单位与换算工具 ======
const getDrugConfig = (item) => packagingList.value.find(p => p.name === item.name && p.spec === item.spec);

const getPackSize = (item) => {
    const config = getDrugConfig(item);
    if (config) return config.packSize;
    if (item.spec) { const match = item.spec.match(/\*(\d+)/); if (match) { const size = parseInt(match[1], 10); if (size > 1) return size; } }
    return 1;
};
const getUnitName = (item) => {
    const config = getDrugConfig(item);
    if (config && config.unit) return config.unit;
    if (item.spec) {
        if (item.spec.includes('*')) {
            const suffix = item.spec.replace(/.*\*\d+/, '');
            return suffix.split('/')[0].replace(/[^a-zA-Z\u4e00-\u9fa5]/g, '') || '支';
        }
        const match = item.spec.match(/([\u4e00-\u9fa5])[^\u4e00-\u9fa5]*$/);
        if (match) return match[1];
    }
    return '支';
};
const getLargeUnitName = (item) => {
    const config = getDrugConfig(item);
    if (config && config.largeUnit) return config.largeUnit;
    return '盒';
};
const formatDualUnit = (val, item) => {
    if (val === null || val === undefined) return '-';
    const size = getPackSize(item);
    const unitName = getUnitName(item);
    if (size <= 1) return `${val}${unitName}`;
    const isNegative = val < 0;
    const absVal = Math.abs(val);
    const boxes = Math.floor(absVal / size);
    const units = absVal % size;
    const largeUnitName = getLargeUnitName(item);
    let text = '';
    if (boxes > 0) text += `${boxes}${largeUnitName}`;
    if (units > 0) text += `${units}${unitName}`;
    if (text === '') text = `0${unitName}`;
    return (isNegative ? '-' : '') + text;
};
const parseStockToBaseUnit = (stockStr, specStr) => {
    if (!stockStr) return 0;
    const str = String(stockStr).trim();
    const boxMatch = str.match(/(\d+)\s*盒/);
    if (boxMatch) {
        const boxes = parseInt(boxMatch[1], 10) || 0;
        let units = 0;
        const restStr = str.substring(boxMatch.index + boxMatch[0].length);
        const restNumMatch = restStr.match(/(\d+)/);
        if (restNumMatch) units = parseInt(restNumMatch[1], 10);
        let packSize = 1;
        if (specStr) { const specMatch = String(specStr).match(/\*(\d+)/); if (specMatch) packSize = parseInt(specMatch[1], 10); }
        return boxes * packSize + units;
    }
    return parseInt(str, 10) || 0;
};

const updateDualCount = (item, type, val) => {
    const packSize = getPackSize(item);
    const currentTotal = item.actual === null ? 0 : item.actual;
    let currentBox = Math.floor(currentTotal / packSize);
    let currentUnit = currentTotal % packSize;
    const inputVal = val === '' ? 0 : parseInt(val);
    if (type === 'box') currentBox = inputVal; else currentUnit = inputVal;
    updateCount(item.id, (currentBox * packSize) + currentUnit);
};

const updateCount = async (id, val) => {
    const item = masterList.value.find(i => i.id === id);
    if (item) {
        item.actual = val;
        try { await axios.post(`${API_BASE_URL}/DrugInventory/update`, { id, actual: val }); } catch (e) { }
    }
};

const getTaskProgress = (task) => {
    const total = task.itemIds.length;
    const done = masterList.value.filter(i => task.itemIds.includes(i.id) && i.actual !== null).length;
    return Math.round((done / total) * 100);
};

// ====== 四表合一：核心聚合逻辑 ======
const aggregatedList = computed(() => {
    const groups = {};
    masterList.value.forEach(item => {
        const key = `${item.name}_${item.spec}`;
        if (!groups[key]) {
            groups[key] = {
                id: `agg_${key}`, code: item.code, name: item.name, spec: item.spec, locations: [],
                stock: 0, fieldActual: 0, countedCount: 0, totalCount: 0,
                surplusQty: 0, overageQty: 0, returnQty: 0, damageQty: 0, stopQty: 0,
                rawItems: []
            };
        }
        const g = groups[key];
        g.locations.push(item.location);
        g.stock += item.stock;
        g.totalCount++;
        g.rawItems.push(item);

        if (item.actual !== null) {
            g.fieldActual += item.actual;
            g.countedCount++;
        }
    });

    return Object.values(groups).map(g => {
        const isMatch = (ext) => ext.name === g.name && ext.spec === g.spec;

        g.surplusQty = extraData.value.surplus.filter(isMatch).reduce((sum, e) => sum + e.qty, 0);
        g.overageQty = extraData.value.overages.filter(isMatch).reduce((sum, e) => sum + e.qty, 0); // 👈 提取盘盈数量
        g.returnQty = extraData.value.returns.filter(isMatch).reduce((sum, e) => sum + e.qty, 0);
        g.damageQty = extraData.value.damages.filter(isMatch).reduce((sum, e) => sum + e.qty, 0);
        g.stopQty = extraData.value.stops.filter(isMatch).reduce((sum, e) => sum + e.qty, 0);

        const allCounted = g.countedCount === g.totalCount;
        const noCounted = g.countedCount === 0;

        // 💡 核心公式修改：原始账面 + 结余量 - 盘盈量
        const finalStock = g.stock + g.surplusQty - g.overageQty;

        let finalActual = null;
        if (!noCounted || g.returnQty > 0 || g.damageQty > 0 || g.stopQty > 0) {
            finalActual = (noCounted ? 0 : g.fieldActual) + g.returnQty + g.damageQty - g.stopQty;
        }

        return {
            ...g,
            location: g.locations.join(', '),
            originalStock: g.stock,
            stock: finalStock,
            actual: finalActual,
            isFullyCounted: allCounted
        };
    });
});

const managerDisplayList = computed(() => {
    let list = isAggregated.value ? aggregatedList.value : masterList.value;

    if (searchQuery.value) {
        const keyword = searchQuery.value.toLowerCase();
        list = list.filter(item =>
            (item.name && item.name.toLowerCase().includes(keyword)) ||
            (item.code && String(item.code).toLowerCase().includes(keyword))
        );
    }

    return [...list].sort((a, b) => {
        const getSortWeight = (item) => {
            const isUncounted = isAggregated.value ? (item.countedCount === 0) : (item.actual === null);
            const isPartiallyCounted = isAggregated.value ? (item.countedCount > 0 && item.countedCount < item.totalCount) : false;
            const isFullyCounted = isAggregated.value ? (item.countedCount === item.totalCount) : (item.actual !== null);

            if (isFullyCounted) {
                const diff = Math.abs(item.actual - item.stock);
                return diff > 0 ? 40 : 10;
            }
            if (isPartiallyCounted) return 30;
            if (isUncounted) return 20;

            return 0;
        };

        const weightA = getSortWeight(a);
        const weightB = getSortWeight(b);

        if (weightA !== weightB) return weightB - weightA;

        if (weightA === 40) {
            const diffA = Math.abs(a.actual - a.stock);
            const diffB = Math.abs(b.actual - b.stock);
            if (diffA !== diffB) return diffB - diffA;
        }

        const locA = a.location || a.code || '';
        const locB = b.location || b.code || '';
        return locA.localeCompare(locB);
    });
});

const getRowClass = (item) => {
    if (item.actual === null) return '';
    if (isAggregated.value && !item.isFullyCounted) return '';
    return item.actual === item.stock ? 'row-success' : 'row-danger';
};

const resetInventory = async () => {
    const password = prompt('请输入管理员密码以重置盘点数据:');
    if (password === '1714') {
        try {
            await axios.post(`${API_BASE_URL}/DrugInventory/reset`);
            await fetchData();
            subTasks.value = [];
            currentView.value = 'manager';
            alert('盘点数据已成功重置！');
        } catch (e) { alert('重置失败'); }
    } else if (password !== null) {
        alert('密码错误，取消重置！');
    }
};

// ====== 包装规格管理操作 ======
const promptForPackagingConfig = () => {
    const password = prompt('请输入密码访问规格管理:');
    if (password === '1714') {
        showPackagingConfig.value = true;
    } else if (password !== null) {
        alert('密码错误');
    }
};

const addNewSpec = () => {
    specSearchQuery.value = '';
    packagingList.value.unshift({
        code: '', name: '', spec: '', packSize: 1, unit: '支', largeUnit: '盒', isNew: true
    });
};

const removeSpec = (item) => {
    const realIndex = packagingList.value.indexOf(item);
    if (realIndex > -1) packagingList.value.splice(realIndex, 1);
};

const saveSpecs = async () => {
    const invalidItem = packagingList.value.find(p => p.isNew && !p.code);
    if (invalidItem) return alert('请为新增的药品填写“编码”！(编码是唯一标识)');
    try {
        const payload = packagingList.value.map(p => ({
            code: p.code, name: p.name, spec: p.spec,
            packSize: p.packSize, pack_size: p.packSize,
            unit: p.unit, largeUnit: p.largeUnit, large_unit: p.largeUnit
        }));
        await axios.post(`${API_BASE_URL}/DrugInventory/specs`, payload);
        alert('包装规格配置已保存到数据库');
        showPackagingConfig.value = false;
        packagingList.value.forEach(p => p.isNew = false);
    } catch (e) { alert('保存失败: ' + (e.response?.data?.error || e.message)); }
};

const autoGenerateSpecs = () => {
    const specs = [];
    const seenCodes = new Set();
    const currentList = Array.isArray(packagingList.value) ? packagingList.value : [];
    const existingMap = new Map(currentList.map(p => [p.code, p]));

    masterList.value.forEach(item => {
        if (!item.spec || seenCodes.has(item.code)) return;
        seenCodes.add(item.code);

        let size = 1; let unit = null; let largeUnit = null;
        const match = item.spec ? item.spec.match(/\*(\d+)(.*)/) : null;

        if (match) {
            size = parseInt(match[1], 10);
            const suffix = match[2] ? match[2].trim() : '';
            if (suffix.includes('/')) {
                const parts = suffix.split('/');
                unit = parts[0].replace(/[^a-zA-Z\u4e00-\u9fa5]/g, '') || '支';
                largeUnit = parts[1].replace(/[^a-zA-Z\u4e00-\u9fa5]/g, '') || '盒';
            } else {
                unit = suffix.replace(/[^a-zA-Z\u4e00-\u9fa5]/g, '') || '支';
                largeUnit = '盒';
            }
        } else if (item.spec && item.spec.includes('/')) {
            const parts = item.spec.split('/');
            unit = parts[parts.length - 1].replace(/[^a-zA-Z\u4e00-\u9fa5]/g, '') || '支';
        }

        if (existingMap.has(item.code)) {
            const existing = existingMap.get(item.code);
            if (unit) existing.unit = unit;
            if (largeUnit) existing.largeUnit = largeUnit;
            if (size > 1) existing.packSize = size;
            specs.push(existing);
            return;
        }

        specs.push({
            code: item.code, name: item.name, spec: item.spec || '',
            packSize: size, unit: unit || '支', largeUnit: largeUnit
        });
    });
    packagingList.value = specs;
};

// ====== 导入功能 (严格按列读取版) ======
const triggerFileUpload = () => fileInput.value.click();

const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const results = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

        const excelCompressMap = new Map();
        let tempId = 1;

        // 从第2行开始读取 (跳过表头 i=0)
        for (let i = 1; i < results.length; i++) {
            const row = results[i];
            if (!row || row.length === 0) continue;

            // 固定列位解析：0=编码, 1=名称, 2=规格, 3=位置, 4=库存
            if (row[0] || row[1]) {
                const code = row[0] ? String(row[0]).trim() : `RND${Date.now()}${i}`;
                const name = row[1] ? String(row[1]).trim() : '';
                const spec = row[2] ? String(row[2]).trim() : '';
                const rawLocation = row[3] ? String(row[3]).trim() : '';
                const baseStock = parseStockToBaseUnit(row[4], row[2]);

                // 👉 恢复原有的按减号/破折号拆分逻辑
                const locations = rawLocation.split(/[-—－]/).map(loc => loc.trim()).filter(loc => loc);
                const locArray = locations.length > 0 ? locations : ['新增位置/无'];

                locArray.forEach((loc, index) => {
                    // 恢复原有逻辑：拆分出的第一个货位继承全部账面库存，后续货位账面库存记为 0
                    const stockVal = index === 0 ? baseStock : 0;
                    const actualVal = isSpecialLoc(loc) ? stockVal : null;
                    const uniqueKey = `${name}_${spec}_${loc}`;

                    if (excelCompressMap.has(uniqueKey)) {
                        const existing = excelCompressMap.get(uniqueKey);
                        existing.stock += stockVal;
                        if (isSpecialLoc(loc)) existing.actual += stockVal;
                    } else {
                        excelCompressMap.set(uniqueKey, {
                            id: tempId++, code, name, spec, location: loc, stock: stockVal, actual: actualVal
                        });
                    }
                });
            }
        }

        const parsedExcelData = Array.from(excelCompressMap.values());
        let finalDataToUpload = [];

        if (isMergeImport.value) {
            finalDataToUpload = parsedExcelData.map(newItem => {
                const oldItem = masterList.value.find(dbItem => dbItem.name === newItem.name && dbItem.spec === newItem.spec && dbItem.location === newItem.location);
                if (oldItem) newItem.actual = oldItem.actual;

                if (isSpecialLoc(newItem.location)) {
                    newItem.actual = newItem.stock;
                }
                return newItem;
            });

            masterList.value.forEach(oldItem => {
                if (oldItem.actual !== null) {
                    const existsInNew = finalDataToUpload.find(newItem => newItem.name === oldItem.name && newItem.spec === oldItem.spec && newItem.location === oldItem.location);
                    if (!existsInNew) {
                        const isSpec = isSpecialLoc(oldItem.location);
                        finalDataToUpload.push({
                            ...oldItem,
                            stock: 0,
                            actual: isSpec ? 0 : oldItem.actual,
                            id: tempId++
                        });
                    }
                }
            });
        } else {
            if (!confirm('未勾选"保留预盘点导入"，本次导入将彻底清空之前的现场盘点进度，是否继续？')) { event.target.value = ''; return; }
            finalDataToUpload = parsedExcelData;
        }

        if (finalDataToUpload.length > 0) {
            axios.post(`${API_BASE_URL}/DrugInventory/import`, finalDataToUpload)
                .then(() => { alert('主库存导入成功！'); fetchData(); })
                .catch(err => alert('导入失败: ' + err.message));
        }
    };
    reader.readAsArrayBuffer(file);
    event.target.value = '';
};

const triggerExtraUpload = (type) => { extraFileInput.value.click(); };
const handleExtraFileUpload = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const results = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

        const payload = [];
        for (let i = 1; i < results.length; i++) {
            const row = results[i];
            if (!row || (!row[0] && !row[1])) continue;

            payload.push({
                code: row[0] ? String(row[0]).trim() : `EXT${Date.now()}${i}`,
                name: row[1] ? String(row[1]).trim() : '',
                spec: row[2] ? String(row[2]).trim() : '',
                qty: parseStockToBaseUnit(row[3], row[2])
            });
        }

        if (payload.length > 0) {
            axios.post(`${API_BASE_URL}/DrugInventory/importExtra/${extraTab.value}`, payload)
                .then(() => { alert(`${extraTabName.value}表导入成功！`); fetchExtras(); })
                .catch(err => alert('导入失败: ' + err.message));
        } else {
            alert('未解析到数据，请检查Excel');
        }
    };
    reader.readAsArrayBuffer(file);
    event.target.value = '';
};

// ====== 辅助盘点数据：手动新增与智能搜索功能 ======
const isAddingExtra = ref(false);
const extraSearchQuery = ref('');
const showExtraDropdown = ref(false);
const selectedExtraDrug = ref(null);
const newExtraQty = ref('');

const extraDrugSuggestions = computed(() => {
    if (!extraSearchQuery.value) return [];
    const keyword = extraSearchQuery.value.toLowerCase();
    return packagingList.value.filter(p =>
        (p.name && p.name.toLowerCase().includes(keyword)) ||
        (p.code && String(p.code).toLowerCase().includes(keyword)) ||
        (p.spec && p.spec.toLowerCase().includes(keyword))
    ).slice(0, 20);
});

const startAddExtra = () => {
    isAddingExtra.value = true;
    extraSearchQuery.value = '';
    selectedExtraDrug.value = null;
    newExtraQty.value = '';
    showExtraDropdown.value = false;
};

const handleExtraSearchInput = () => {
    selectedExtraDrug.value = null;
    showExtraDropdown.value = true;
};

const selectExtraDrug = (drug) => {
    selectedExtraDrug.value = drug;
    extraSearchQuery.value = `${drug.name} (${drug.spec})`;
    showExtraDropdown.value = false;
};

const saveNewExtra = async () => {
    if (!selectedExtraDrug.value) return alert('请必须从下拉列表中点击选择一个规范的药品！');
    if (!newExtraQty.value || newExtraQty.value <= 0) return alert('请输入正确的数量！');

    const list = extraData.value[extraTab.value];
    const existingItem = list.find(item => item.code === selectedExtraDrug.value.code);

    if (existingItem) {
        existingItem.qty += newExtraQty.value;
    } else {
        list.unshift({
            code: selectedExtraDrug.value.code,
            name: selectedExtraDrug.value.name,
            spec: selectedExtraDrug.value.spec,
            qty: newExtraQty.value
        });
    }

    try {
        await axios.post(`${API_BASE_URL}/DrugInventory/importExtra/${extraTab.value}`, list);
        alert('添加成功！');
        isAddingExtra.value = false;
        fetchExtras();
    } catch (e) { alert('保存失败: ' + e.message); }
};

const deleteExtraRecord = async (index) => {
    if (!confirm('确定要删除这条记录吗？')) return;
    const list = extraData.value[extraTab.value];
    list.splice(index, 1);

    try {
        await axios.post(`${API_BASE_URL}/DrugInventory/importExtra/${extraTab.value}`, list);
        fetchExtras();
    } catch (e) { alert('删除失败: ' + e.message); }
};

// ====== 导出总单 ======
const exportMasterTask = () => {
    let data = [];

    // 生成状态差异文本的辅助函数
    const getDiffText = (diff, item) => {
        if (diff === '') return '';
        if (diff === 0) return '正常';
        return diff > 0 ? `+${diff}${getUnitName(item)}` : `${diff}${getUnitName(item)}`;
    };

    if (isAggregated.value) {
        data.push([
            "药品编码", "药品名称", "规格", "药柜位置(汇总)",
            "原始账面", "结余量(+)", "盘盈量(-)", "最终账面",
            "现场盘点", "退药量(+)", "破损量(+)", "停嘱量(-)", "最终盘点总数", "状态差异"
        ]);

        aggregatedList.value.forEach(item => {
            const diff = item.actual !== null ? item.actual - item.stock : '';
            data.push([
                item.code, item.name, item.spec, item.location,
                formatDualUnit(item.originalStock, item),
                item.surplusQty > 0 ? formatDualUnit(item.surplusQty, item) : '-',
                item.overageQty > 0 ? '-' + formatDualUnit(item.overageQty, item) : '-', // 👈 加上这行数据
                formatDualUnit(item.stock, item),
                item.fieldActual !== null ? formatDualUnit(item.fieldActual, item) : '-',
                item.returnQty > 0 ? formatDualUnit(item.returnQty, item) : '-',
                item.damageQty > 0 ? formatDualUnit(item.damageQty, item) : '-',
                item.stopQty > 0 ? formatDualUnit(item.stopQty, item) : '-',
                item.actual !== null ? formatDualUnit(item.actual, item) : '待盘',
                getDiffText(diff, item) // <--- 应用新的单单位格式
            ]);
        });
    } else {
        data.push(["药品编码", "药品名称", "规格", "药柜位置", "账面库存", "实盘数量", "状态差异"]);
        masterList.value.forEach(item => {
            const diff = item.actual !== null ? item.actual - item.stock : '';
            data.push([
                item.code, item.name, item.spec, item.location,
                formatDualUnit(item.stock, item),
                item.actual !== null ? formatDualUnit(item.actual, item) : '待盘',
                getDiffText(diff, item) // <--- 应用新的单单位格式
            ]);
        });
    }

    const ws = XLSX.utils.aoa_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, isAggregated.value ? "总盘点单(汇总附明细)" : "总盘点单(位置明细)");
    XLSX.writeFile(wb, "总盘点单.xlsx");
};

// ====== 导出子单 ======
const exportSubTasks = () => {
    if (subTasks.value.length === 0) return;
    const wb = XLSX.utils.book_new();

    subTasks.value.forEach(task => {
        const data = [["药品编码", "药品名称", "规格", "药柜位置", "账面库存", "实盘数量(请在此列手写)"]];
        const taskItems = masterList.value
            .filter(item => task.itemIds.includes(item.id))
            .sort((a, b) => (a.location || '').localeCompare(b.location || ''));

        taskItems.forEach(item => {
            data.push([
                item.code, item.name, item.spec, item.location,
                formatDualUnit(item.stock, item),
                item.actual !== null ? formatDualUnit(item.actual, item) : ''
            ]);
        });

        const ws = XLSX.utils.aoa_to_sheet(data);
        let safeSheetName = task.name.replace(/[\\/?*\[\]:]/g, '_').substring(0, 31);
        XLSX.utils.book_append_sheet(wb, ws, safeSheetName);
    });

    XLSX.writeFile(wb, "药师执行子盘点单.xlsx");
};

// ====== 盘盈录入 (子任务单新增药品) ======
const showAddDrugModal = ref(false);
const addDrugSearchQuery = ref('');
const showAddDrugDropdown = ref(false);
const selectedAddDrug = ref(null);
const addDrugLocation = ref('新增');
const addDrugQty = ref('');

const addDrugSuggestions = computed(() => {
    if (!addDrugSearchQuery.value) return [];
    const keyword = addDrugSearchQuery.value.toLowerCase();
    return packagingList.value.filter(p =>
        (p.name && p.name.toLowerCase().includes(keyword)) ||
        (p.code && String(p.code).toLowerCase().includes(keyword)) ||
        (p.spec && p.spec.toLowerCase().includes(keyword))
    ).slice(0, 20);
});

const openAddDrugModal = () => {
    showAddDrugModal.value = true;
    addDrugSearchQuery.value = '';
    selectedAddDrug.value = null;
    addDrugLocation.value = '新增';
    addDrugQty.value = '';
};

const selectAddDrugItem = (drug) => {
    selectedAddDrug.value = drug;
    addDrugSearchQuery.value = `${drug.name} (${drug.spec})`;
    showAddDrugDropdown.value = false;
};

const submitNewDrug = async () => {
    if (!selectedAddDrug.value) return alert('必须从下拉列表中选择一个规范的药品！');
    if (!addDrugLocation.value) return alert('请输入所在货位！');
    if (addDrugQty.value === '' || addDrugQty.value < 0) return alert('请输入正确的实盘数量！');

    const newItem = {
        code: selectedAddDrug.value.code,
        name: selectedAddDrug.value.name,
        spec: selectedAddDrug.value.spec,
        location: addDrugLocation.value,
        actual: addDrugQty.value
    };

    try {
        const res = await axios.post(`${API_BASE_URL}/DrugInventory/addItem`, newItem);
        const newId = res.data.id;

        const fullItem = { ...newItem, id: newId, stock: 0, tempInput: addDrugQty.value };
        masterList.value.push(fullItem);

        const currentTask = getCurrentTask();
        if (currentTask) {
            currentTask.itemIds.push(newId);
            await axios.post(`${API_BASE_URL}/DrugInventory/tasks`, subTasks.value);
        }

        alert('盘盈药品录入成功！已自动加入您的盘点列表。');
        showAddDrugModal.value = false;

    } catch (e) {
        alert('添加失败: ' + (e.response?.data || e.message));
    }
};

const clearAllExtras = async () => {
    if (!confirm('🧨 警告：此操作将永久清空【结余】、【盘盈】、【退药】、【破损】、【停嘱】所有5张表的数据！\n\n这通常只在新一轮盘点开始时使用。\n确定要继续吗？')) {
        return;
    }
    const password = prompt('请输入管理员密码以确认清空操作:');
    if (password !== '1714') {
        if (password !== null) alert('密码错误，取消清空！');
        return;
    }

    try {
        await axios.post(`${API_BASE_URL}/DrugInventory/clearExtras`);
        // 👈 重置对象里加上 overages
        extraData.value = { surplus: [], overages: [], returns: [], damages: [], stops: [] };
        alert('✅ 清空成功！所有 5 张辅助表已焕然一新。');
        fetchData();
    } catch (e) {
        alert('清空失败: ' + (e.response?.data || e.message));
    }
};
</script>

<style scoped>
* {
    box-sizing: border-box;
}

/* ====== 全局容器布局 ====== */
.inventory-page {
    width: 100vw !important;
    max-width: 100% !important;
    padding: 10px;
    padding-bottom: 80px;
    background: #f9f9f9;
    min-height: 100vh;
    display: flex;
    flex-direction: column;
}

/* 管理端锁定全屏高度 */
.is-manager-view {
    height: 100vh;
    overflow: hidden;
}

/* ====== 顶栏吸顶与面板控制 ====== */
.sticky-header-container {
    flex-shrink: 0;
    background: #ffffff;
    z-index: 100;
    box-shadow: 0 4px 6px -4px rgba(0, 0, 0, 0.1);
    padding: 10px 20px;
}

.pharmacist-normal-header {
    background: #ffffff;
    padding: 10px 20px;
    border-radius: 8px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
    margin-bottom: 15px;
    position: relative;
}

/* 下方的可滚动区域 */
.main-content-scroll {
    flex: 1;
    overflow-y: auto;
    padding: 15px 20px;
}

/* ====== 折叠条样式 ====== */
.section-toggle-bar {
    display: flex;
    justify-content: space-between;
    background: #f0f7ff;
    padding: 8px 15px;
    border-radius: 4px;
    cursor: pointer;
    font-size: 13px;
    font-weight: bold;
    color: #1890ff;
    user-select: none;
    border: 1px solid #bae0ff;
    transition: background-color 0.2s;
}

.section-toggle-bar:hover {
    background: #e6f7ff;
}

.actions-wrapper {
    padding: 10px 0;
}

.task-cards-wrapper {
    padding: 10px 0;
}


/* ====== 基础元素样式 ====== */
.header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 10px;
    flex-wrap: wrap;
    gap: 10px;
}

.header h2 {
    font-size: 18px;
    margin: 0;
}

.role-selector {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    max-width: 100%;
}

.role-selector select {
    padding: 8px;
    border-radius: 4px;
    border: 1px solid #ddd;
    max-width: 100%;
}

.actions {
    display: flex;
    gap: 10px;
    align-items: center;
    flex-wrap: wrap;
}

.btn-primary {
    background: #1890ff;
    color: white;
    border: none;
    padding: 8px 16px;
    border-radius: 4px;
    cursor: pointer;
}

.btn-primary:disabled {
    background: #ccc;
}

.btn-secondary {
    background: white;
    border: 1px solid #ddd;
    padding: 8px 16px;
    border-radius: 4px;
    cursor: pointer;
    font-weight: bold;
}

.toggle-agg {
    display: flex;
    align-items: center;
    gap: 5px;
    font-size: 14px;
    cursor: pointer;
}

.stats {
    margin-left: auto;
    font-weight: bold;
    color: #666;
    font-size: 12px;
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
}

.has-diff {
    color: #ff4d4f;
}

/* ====== 卡片与列表样式 ====== */
.task-cards {
    display: grid;
    grid-template-columns: repeat(8, 1fr);
    gap: 10px;
}

.card {
    background: white;
    padding: 10px;
    border-radius: 8px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    border: 1px solid transparent;
}

.clickable-card {
    cursor: pointer;
    transition: transform 0.2s, box-shadow 0.2s, border-color 0.2s;
}

.clickable-card:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    border-color: #1890ff;
}

.card h4 {
    font-size: 14px;
    margin: 0 0 5px 0;
}

.card p {
    font-size: 12px;
    margin: 3px 0;
    color: #666;
}

/* 药师端清单 */
.inventory-item {
    background: white;
    padding: 10px;
    margin-bottom: 10px;
    border-radius: 8px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.item-info {
    display: flex;
    align-items: center;
    gap: 15px;
    width: 100%;
}

.loc-badge {
    background: #e6f7ff;
    color: #1890ff;
    padding: 4px 8px;
    border-radius: 4px;
    font-weight: bold;
}

.details {
    display: flex;
    flex-direction: column;
}

.item-action {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    justify-content: space-between;
}

.item-action input {
    padding: 8px;
    border: 1px solid #ddd;
    border-radius: 4px;
    flex: 1;
    min-width: 0;
}

/* ====== 药师端：定位卡片高亮闪烁动画 ====== */
@keyframes flashHighlight {
    0% {
        background-color: #fff;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    }

    20% {
        background-color: #e6f7ff;
        box-shadow: 0 0 0 3px #1890ff;
        transform: scale(1.02);
    }

    80% {
        background-color: #e6f7ff;
        box-shadow: 0 0 0 3px #1890ff;
        transform: scale(1.02);
    }

    100% {
        background-color: #fff;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    }
}

.highlight-flash {
    animation: flashHighlight 3s ease-in-out;
    border-color: #1890ff;
}

/* ====== 大表格样式 ====== */
.data-table {
    width: 100%;
    border-collapse: collapse;
    background: white;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.data-table th,
.data-table td {
    padding: 8px;
    text-align: left;
    border-bottom: 1px solid #f0f0f0;
    font-size: 12px;
}

.data-table th {
    background: #fafafa;
    position: sticky;
    top: 0;
    z-index: 10;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}

/* 内部明细表头不吸顶 */
.inner-table th {
    position: static;
    box-shadow: none;
}

.row-danger {
    background-color: #fff1f0;
}

.tag-pending {
    color: #faad14;
    background: #fffbe6;
    padding: 2px 8px;
    border-radius: 4px;
}

.tag-success {
    color: #52c41a;
    background: #f6ffed;
    padding: 2px 8px;
    border-radius: 4px;
}

.tag-danger {
    color: #ff4d4f;
    background: #fff1f0;
    padding: 2px 8px;
    border-radius: 4px;
}

/* 展开行控制 */
.clickable-row {
    cursor: pointer;
    transition: background-color 0.2s;
}

.clickable-row:hover {
    background-color: #f0f7ff !important;
}

.expand-icon {
    display: inline-block;
    width: 16px;
    font-size: 10px;
    color: #888;
    margin-right: 5px;
    transition: transform 0.2s;
}

.expanded-main-row {
    background-color: #f0f7ff !important;
    border-bottom: none !important;
}

/* 内部嵌套表格样式 */
.expanded-row-wrapper td {
    padding: 0 !important;
    background: #f8fafc;
    border-bottom: 2px solid #e2e8f0;
}

.inner-table-container {
    padding: 12px 20px 20px 40px;
    box-shadow: inset 0 3px 6px -3px rgba(0, 0, 0, 0.05);
}

.inner-table-title {
    font-size: 12px;
    color: #64748b;
    margin-bottom: 8px;
    font-weight: bold;
}

.inner-table {
    width: 100%;
    border-collapse: collapse;
    background: white;
    border-radius: 6px;
    overflow: hidden;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.inner-table th,
.inner-table td {
    padding: 6px 12px;
    border: 1px solid #f0f0f0;
    font-size: 12px;
}

.inner-table th {
    background: #f1f5f9;
    color: #475569;
    font-weight: normal;
}


/* ====== 弹窗及杂项 ====== */
.config-panel-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.5);
    z-index: 1000;
    display: flex;
    justify-content: center;
    align-items: center;
}

.config-panel {
    background: white;
    padding: 20px;
    border-radius: 8px;
    width: 90%;
    max-width: 800px;
    max-height: 80vh;
    display: flex;
    flex-direction: column;
}

.panel-header-sm {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 15px;
}

.table-scroll {
    overflow-y: auto;
    flex: 1;
    border: 1px solid #eee;
}

.btn-sm {
    padding: 4px 12px;
    font-size: 13px;
    margin-left: 10px;
    cursor: pointer;
    background: white;
    border: 1px solid #ddd;
    border-radius: 4px;
}

.btn-sm.active {
    background: #1890ff;
    color: white;
    border-color: #1890ff;
}

.delete-btn {
    background: transparent;
    border: none;
    cursor: pointer;
    font-size: 14px;
    padding: 2px 5px;
}

.delete-btn:hover {
    transform: scale(1.1);
}

.split-group {
    display: flex;
    align-items: center;
    gap: 5px;
    background: white;
    padding: 5px 10px;
    border: 1px solid #ddd;
    border-radius: 4px;
}

.qty-input {
    width: 50px;
    padding: 4px;
    border: 1px solid #ddd;
    border-radius: 4px;
}

.dual-inputs {
    display: flex;
    flex-direction: column;
    gap: 5px;
    flex: 1;
}

.input-group {
    display: flex;
    align-items: center;
    gap: 5px;
}

.input-sm {
    padding: 6px;
    border: 1px solid #ddd;
    border-radius: 4px;
    flex: 1;
    min-width: 0;
}

.search-box {
    display: inline-flex;
    align-items: center;
    margin-right: 10px;
    z-index: 100;
}

.search-input {
    padding: 8px 15px;
    border: 1px solid #d9d9d9;
    border-radius: 20px;
    width: 260px;
    font-size: 13px;
    outline: none;
    transition: all 0.3s;
}

.search-input:focus {
    border-color: #1890ff;
    box-shadow: 0 0 0 2px rgba(24, 144, 255, 0.2);
}

/* ====== 智能联想下拉框 ====== */
.autocomplete-dropdown {
    position: absolute;
    top: 100%;
    left: 8px;
    right: 8px;
    background: white;
    border: 1px solid #d9d9d9;
    border-radius: 4px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    max-height: 250px;
    overflow-y: auto;
    z-index: 9999;
    list-style: none;
    padding: 0;
    margin: 4px 0 0 0;
}

.autocomplete-item {
    padding: 8px 12px;
    cursor: pointer;
    font-size: 13px;
    border-bottom: 1px solid #f0f0f0;
}

.autocomplete-item:hover {
    background-color: #e6f7ff;
}

.autocomplete-item.empty {
    color: #999;
    cursor: default;
    background: #fafafa;
}

.autocomplete-item.empty:hover {
    background: #fafafa;
}

.sticky-header {
    position: sticky;
    top: 0;
    z-index: 100;
    background: white;
    transition: all 0.3s ease;
}

/* 当吸顶时添加阴影 */
.sticky-header.scrolled {
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    border-bottom: 1px solid #e8e8e8;
}

/* ====== 药师端：头部吸顶特效 ====== */
.sticky-pharmacist-header {
    position: sticky;
    top: 0;
    z-index: 100;
    margin: -10px -10px 15px -10px;
    padding: 10px 15px 15px 15px;
    border-radius: 0 0 12px 12px;
    background: rgba(255, 255, 255, 0.95);
    backdrop-filter: blur(8px);
    border-bottom: 1px solid #e2e8f0;
    box-shadow: 0 4px 15px -5px rgba(0, 0, 0, 0.1);
}

/* 👇👇👇 【核心修改】卡片内部布局优化，缩短输入框 👇👇👇 */

/* 1. 让卡片内容横向排列，名字在左，输入框在右 */
.inventory-item {
    background: white;
    padding: 12px 15px;
    margin-bottom: 10px;
    border-radius: 8px;
    display: flex;
    flex-direction: row;
    /* 横向排列 */
    align-items: center;
    /* 垂直居中对齐 */
    gap: 15px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

/* 2. 左边信息区占据大头 (撑满剩余空间) */
.item-info {
    display: flex;
    flex-direction: column;
    /* 名字和位置上下排 */
    align-items: flex-start;
    gap: 6px;
    flex: 1;
    /* 拿走所有剩余宽度 */
    min-width: 0;
    /* 防止文字过长把右边挤爆 */
}

/* 3. 右边输入操作区变得紧凑 */
.item-action {
    display: flex;
    flex-direction: column;
    /* 双单位上下排，单单位居中 */
    align-items: flex-end;
    /* 靠右对齐 */
    gap: 8px;
    width: auto;
    /* 宽度自适应内部输入框 */
    flex-shrink: 0;
    /* 绝对不允许被挤压 */
}

/* 4. 输入框变短到四分之一，并加上右对齐 */
.item-action .input-group {
    display: flex;
    align-items: center;
    width: 100%;
    justify-content: flex-end;
}

.item-action .input-sm {
    width: 80px !important;
    /* 👈 【极其关键】死死固定输入框宽度为 80px (约屏幕的四分之一) */
    padding: 8px !important;
    text-align: center;
    /* 数字居中，像购物车一样好看 */
    border: 1px solid #d9d9d9;
    border-radius: 6px;
    font-size: 16px;
    font-weight: bold;
    color: #1890ff;
    transition: all 0.3s;
}

/* 输入框聚焦时的颜色 */
.item-action .input-sm:focus {
    border-color: #1890ff;
    box-shadow: 0 0 0 2px rgba(24, 144, 255, 0.2);
}

/* “已录入”对勾的样式优化 */
.saved-mark {
    font-size: 12px;
    color: #52c41a;
    font-weight: bold;
}

.back-to-top-btn {
    position: fixed;
    bottom: 40px;
    right: 20px;
    background: #1890ff;
    color: white;
    border: none;
    border-radius: 50%;
    width: 50px;
    height: 50px;
    font-size: 12px;
    font-weight: bold;
    cursor: pointer;
    box-shadow: 0 4px 12px rgba(24, 144, 255, 0.3);
    z-index: 9999;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    transition: all 0.3s;
}

.back-to-top-btn:hover {
    transform: translateY(-5px);
    box-shadow: 0 6px 16px rgba(24, 144, 255, 0.4);
}

/* ====== 默认状态 (电脑端) ====== */
.mobile-title {
    display: none;
    /* 电脑端隐藏简称 */
}

/* ====== 响应式：当屏幕宽度小于 768px 时 (手机端/竖屏平板) ====== */
@media (max-width: 768px) {

    /* 卡片网格变成密集的自适应小方块 */
    .task-cards {
        grid-template-columns: repeat(auto-fill, minmax(60px, 1fr)) !important;
        gap: 8px !important;
    }

    /* 卡片变成类似 App 按钮的样子 */
    .card {
        padding: 10px 5px !important;
        min-height: 50px;
        display: flex;
        align-items: center;
        justify-content: center;
    }

    /* 隐藏电脑端大标题和所有文字详情 */
    .desktop-title,
    .card-details {
        display: none !important;
    }

    /* 显示手机端超短简称 */
    .mobile-title {
        display: block !important;
        margin: 0;
        font-size: 16px;
        font-weight: bold;
        text-align: center;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
}
</style>