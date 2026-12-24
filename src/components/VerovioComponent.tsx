import { defineComponent } from 'vue'
import { useVerovioComponent } from '@/composables/useVerovioComponent'
import useVerovioStyles from '@/styles/useVerovioStylesJsx'
import LoadingSpinner from '@/components/LoadingSpinner.vue'
import svgIcon from '@/components/svgIcon.vue'

const VerovioComponent = defineComponent({
  setup() {
    const classes = useVerovioStyles()
    const ctx = useVerovioComponent()

    return () => (
      <div class={classes.value.verovio}>
        <div class={classes.value.performance}>
          <canvas width={60} height={60} ref={ctx.canvasRef} />
        </div>

        <div style={{ display: 'flex', alignItems: 'center' }}>
          <span class={classes.value.text}>{ctx.segmentedId.value}</span>
          {ctx.error.value ? <span class={classes.value.errorText}>{ctx.error.value}</span> : null}

          <button class={classes.value.btn} onClick={() => ctx.update(3, 6)}>
            updateSegmentedID
          </button>
          <button class={classes.value.btn} onClick={ctx.getOptions}>
            getOptions
          </button>
          <button class={classes.value.btn} onClick={ctx.getDefaultOptions}>
            getDefaultOptions
          </button>
          <button class={classes.value.btn} onClick={ctx.getMEI}>
            getMEI
          </button>
          <button class={classes.value.btn} onClick={ctx.getElementAttr}>
            getElementAttr
          </button>

          <input
            ref={ctx.fileInputRef}
            style={{ display: 'none' }}
            onChange={ctx.handleFileChange}
            multiple={false}
            type="file"
            id={`fileInput-${ctx.random.value}`}
          />
          <label for={`fileInput-${ctx.random.value}`}>
            <button
              class={classes.value.btn}
              onMouseover={() => (ctx.isChooseHover.value = true)}
              onMouseout={() => (ctx.isChooseHover.value = false)}
              onClick={ctx.triggerFileInput}
            >
              <svgIcon
                name={ctx.isChooseHover.value ? 'file-open-active' : 'file-open'}
                width="16px"
                height="16px"
              />
            </button>
          </label>
        </div>

        <div class={classes.value.verovioContainerWrapper}>
          <div
            class={classes.value.verovioListContainer}
            id={`verovio-list-container-${ctx.random.value}`}
          >
            {ctx.renderResultList.value.map((item, index) => (
              <div
                class={classes.value.verovioListItem}
                onClick={() => ctx.handlePageChange(index + 1)}
                key={index}
              >
                <div
                  class={classes.value.svgContainer}
                  innerHTML={item}
                />
                <div class={classes.value.pageNum}>{index + 1}</div>
              </div>
            ))}
          </div>

          {ctx.loading.value ? (
            <div class={classes.value.verovioContainer}>
              <LoadingSpinner />
            </div>
          ) : (
            <div class={classes.value.verovioContainer}>
              <div
                innerHTML={ctx.svgRef.value}
                class={classes.value.verovioContainerSvg}
                id={ctx.instanceId.value}
              />
            </div>
          )}
        </div>
      </div>
    )
  },

  components: {
    LoadingSpinner,
    svgIcon
  }
})

export default VerovioComponent
