import { defineStyles } from '@/styles/defineStyles'

const useVerovioStyles = defineStyles({
  verovio: {
    height: '100%',
    width: '100%'
  },
  verovioContainerWrapper: {
    display: 'flex',
    width: '100%',
    height: '100%'
  },
  verovioContainer: {
    width: '100%',
    height: 'calc(100% - 25px)'
  },
  verovioListContainer: {
    height: 'calc(100% - 25px)',
    'overflow-y': 'auto',
    'overflow-x': 'hidden',
    '&::-webkit-scrollbar': {
      width: '6px'
    },
    '&:hover::-webkit-scrollbar-thumb': {
      backgroundColor: '#2c3e50'
    },
    '&:active::-webkit-scrollbar-thumb': {
      backgroundColor: '#2c3e50'
    },
    '&::-webkit-scrollbar-track': {
      'background-color': '#fff'
    },
    '&::-webkit-scrollbar-thumb': {
      'background-color': '#fff',
      'border-radius': '20px'
    }
  },
  verovioListItem: {
    padding: '12px',
    // offscreen thumbnails skip layout/paint
    'content-visibility': 'auto',
    'contain-intrinsic-size': 'auto 240px'
  },
  verovioContainerSvg: {
    width: '100%',
    height: '100%',
    '& svg': {
      width: '100%',
      height: '100%',
      display: 'block'
    }
  },
  svgContainer: {
    'justify-content': 'center',
    display: 'flex',
    '&:first-child': {
      margin: '12px'
    }
  },
  performance: {
    position: 'absolute',
    right: 0,
    top: 0
  },
  box: {
    margin: '10px'
  },
  text: {
    color: '#2c3e50'
  },
  errorText: {
    color: '#c0392b',
    margin: '0 6px'
  },
  btn: {
    outline: 'none',
    border: 'solid 1px #2c3e50',
    borderRadius: '4px',
    margin: '6px',
    backgroundColor: '#fff',
    color: '#2c3e50',
    '&:hover': {
      backgroundColor: '#2c3e50',
      color: '#fff',
      cursor: 'pointer'
    }
  },
  pageNum: {
    display: 'flex',
    justifyContent: 'center',
    color: '#2c3e50'
  }
})

export default useVerovioStyles
